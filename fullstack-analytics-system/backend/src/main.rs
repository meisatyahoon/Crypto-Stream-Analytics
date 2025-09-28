use axum::{
    routing::get,
    Router,
    Json,
    extract::State
};
use serde::{Serialize, Deserialize};
use std::net::SocketAddr;
use tokio::net::TcpListener;
use tower_http::cors::{CorsLayer, Any};
use rdkafka::config::ClientConfig;
use rdkafka::consumer::{Consumer, StreamConsumer};
use rdkafka::Message;
use std::sync::{Arc, Mutex};
use std::collections::HashMap;
use futures::StreamExt;

#[derive(Serialize, Deserialize, Clone, Debug)]
struct Trade {
    #[serde(deserialize_with = "string_or_f64")]
    price_in_sol: f64,
    token_address: String,
}

// Custom deserializer function to handle both string and f64
fn string_or_f64<'de, D>(deserializer: D) -> Result<f64, D::Error>
where
    D: serde::Deserializer<'de>,
{
    struct StringOrF64Visitor;

    impl<'de> serde::de::Visitor<'de> for StringOrF64Visitor {
        type Value = f64;

        fn expecting(&self, formatter: &mut std::fmt::Formatter) -> std::fmt::Result {
            formatter.write_str("a string or a floating-point number")
        }

        fn visit_f64<E>(self, value: f64) -> Result<f64, E>
        where
            E: serde::de::Error,
        {
            Ok(value)
        }

        fn visit_str<E>(self, value: &str) -> Result<f64, E>
        where
            E: serde::de::Error,
        {
            value.parse().map_err(serde::de::Error::custom)
        }
    }

    deserializer.deserialize_any(StringOrF64Visitor)
}


#[derive(Serialize, Clone, Default)]
struct ChartData {
    price: Vec<f64>,
    rsi: Vec<f64>,
}

// Struct to hold state for RSI calculation
struct RsiCalculator {
    gains: Vec<f64>,
    losses: Vec<f64>,
    last_price: Option<f64>,
    period: usize,
}

impl RsiCalculator {
    fn new(period: usize) -> Self {
        RsiCalculator {
            gains: Vec::new(),
            losses: Vec::new(),
            last_price: None,
            period,
        }
    }

    fn calculate(&mut self, current_price: f64) -> Option<f64> {
        if let Some(last_price) = self.last_price {
            let change = current_price - last_price;
            let gain = if change > 0.0 { change } else { 0.0 };
            let loss = if change < 0.0 { -change } else { 0.0 };

            self.gains.push(gain);
            self.losses.push(loss);

            if self.gains.len() > self.period {
                self.gains.remove(0);
                self.losses.remove(0);
            }

            if self.gains.len() == self.period {
                let avg_gain: f64 = self.gains.iter().sum::<f64>() / self.period as f64;
                let avg_loss: f64 = self.losses.iter().sum::<f64>() / self.period as f64;

                if avg_loss == 0.0 {
                    return Some(100.0);
                }

                let rs = avg_gain / avg_loss;
                let rsi = 100.0 - (100.0 / (1.0 + rs));
                return Some(rsi);
            }
        }

        self.last_price = Some(current_price);
        None
    }
}

// A simple in-memory store for our chart data and RSI calculators
type AppState = Arc<Mutex<HashMap<String, (ChartData, RsiCalculator)>>>;

// Handler for the /data endpoint
async fn get_data(
    State(app_state): State<AppState>,
) -> Json<HashMap<String, ChartData>> {
    let data_map = app_state.lock().unwrap();
    let mut response_data = HashMap::new();
    for (token, (chart_data, _)) in data_map.iter() {
        response_data.insert(token.clone(), chart_data.clone());
    }
    Json(response_data)
}

#[tokio::main]
async fn main() {
    let app_state: AppState = Arc::new(Mutex::new(HashMap::new()));
    let cloned_state = Arc::clone(&app_state);

    tokio::spawn(async move {
        consume_trades(cloned_state).await;
    });

    let cors = CorsLayer::new().allow_origin(Any);

    let app = Router::new()
        .route("/data", get(get_data))
        .layer(cors)
        .with_state(app_state);

    let addr = SocketAddr::from(([127, 0, 0, 1], 3000));
    let listener = TcpListener::bind(addr).await.unwrap();

    println!("Backend running at http://{}", addr);

    axum::serve(listener, app).await.unwrap();
}

// Redpanda consumer logic
async fn consume_trades(app_state: AppState) {
    let consumer: StreamConsumer = ClientConfig::new()
        .set("group.id", "my_rust_consumer")
        .set("bootstrap.servers", "localhost:9092")
        .set("auto.offset.reset", "earliest")
        .create()
        .expect("Consumer creation failed");

    consumer.subscribe(&["trade-data"])
        .expect("Can't subscribe to trade-data topic");

    println!("Subscribed to Redpanda topic 'trade-data'");

    while let Some(msg) = consumer.stream().next().await {
        match msg {
            Ok(m) => {
                if let Some(payload) = m.payload() {
                    let trade: Trade = serde_json::from_slice(payload).unwrap();
                    
                    let mut state = app_state.lock().unwrap();
                    let (chart_data, rsi_calc) = state.entry(trade.token_address.clone())
                        .or_insert_with(|| (ChartData::default(), RsiCalculator::new(14)));

                    chart_data.price.push(trade.price_in_sol);
                    if let Some(rsi_value) = rsi_calc.calculate(trade.price_in_sol) {
                        chart_data.rsi.push(rsi_value);
                    } else {
                        chart_data.rsi.push(0.0);
                    }
                }
            }
            Err(e) => eprintln!("Error while consuming: {:?}", e),
        }
    }
}