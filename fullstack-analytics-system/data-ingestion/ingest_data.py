import pandas as pd
from kafka import KafkaProducer
import json
import time

def ingest_data():
    producer = KafkaProducer(
        bootstrap_servers=['localhost:9092'],
        value_serializer=lambda v: json.dumps(v).encode('utf-8')
    )

    df = pd.read_csv('trades_data.csv')

    for _, row in df.iterrows():
        trade_data = row.to_dict()
        
        # Explicitly convert numeric columns to float to prevent them from being strings
        # Adjust this list based on which fields are causing the issue
        numeric_fields = [
            'amount_in_sol',
            'amount_in_token',
            'change_in_sol',
            'change_in_tokens',
            'price_in_sol',
            'virtual_sol_reserves',
            'virtual_token_reserves',
            'real_sol_reserves',
            'real_token_reserves',
            'fee_amount',
            'creator_fee_amount'
        ]

        for field in numeric_fields:
            if field in trade_data and pd.notna(trade_data[field]):
                try:
                    trade_data[field] = float(trade_data[field])
                except (ValueError, TypeError):
                    trade_data[field] = 0.0 # Default to 0.0 if conversion fails

        producer.send('trade-data', trade_data)
        print(f"Produced message for signature: {trade_data['transaction_signature']}")
        time.sleep(0.01) # Small delay to simulate real-time stream

    producer.flush()
    print("Data ingestion complete.")

if __name__ == "__main__":
    ingest_data()