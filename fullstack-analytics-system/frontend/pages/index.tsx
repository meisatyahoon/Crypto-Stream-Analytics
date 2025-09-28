import { useEffect, useState } from "react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import ChartModal from "../components/ChartModal"; // Import the new modal component

type ChartData = {
  price: number[];
  rsi: number[];
};

type AppData = {
  [token: string]: ChartData;
};

const shortenAddress = (address: string) => {
  if (address.length < 10) {
    return address;
  }
  return `${address.substring(0, 4)}...${address.substring(address.length - 4)}`;
};

export default function Home() {
  const [data, setData] = useState<AppData | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [modalChart, setModalChart] = useState<'price' | 'rsi' | null>(null);

  useEffect(() => {
    fetch("http://127.0.0.1:3000/data")
      .then((res) => res.json())
      .then((resData: AppData) => {
        setData(resData);
        if (Object.keys(resData).length > 0) {
          setToken(Object.keys(resData)[0]);
        }
      })
      .catch(error => console.error("Error fetching data:", error));
  }, []);

  if (!data || !token) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: '#1e2125', color: '#f0f0f0' }}>
        <p>Loading...</p>
      </div>
    );
  }

  const chartData = data[token].price.map((price, idx) => ({
    name: idx + 1,
    price,
    rsi: data[token].rsi[idx],
  }));

  const tokenAddresses = Object.keys(data);

  return (
    <div style={{ fontFamily: 'Arial, sans-serif', backgroundColor: '#1e2125', color: '#f0f0f0', minHeight: '100vh', padding: '20px' }}>
      <header style={{ textAlign: 'center', marginBottom: '40px', borderBottom: '1px solid #333', paddingBottom: '20px' }}>
        <h1 style={{ fontSize: '2.5rem', color: '#61dafb' }}>Solana Analytics Dashboard</h1>
      </header>
      
      <main>
        <div style={{ maxWidth: '900px', margin: '0 auto', backgroundColor: '#2a2d32', borderRadius: '10px', padding: '30px', boxShadow: '0 4px 15px rgba(0, 0, 0, 0.5)' }}>
          <div style={{ marginBottom: '30px', display: 'flex', alignItems: 'center', gap: '15px' }}>
            <label htmlFor="token-select" style={{ fontSize: '1.2rem', color: '#bbb' }}>Select a Token:</label>
            <select
              id="token-select"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              style={{ padding: '10px', borderRadius: '5px', border: '1px solid #555', backgroundColor: '#333', color: '#fff', fontSize: '1rem', flex: 1, minWidth: '200px' }}
            >
              {tokenAddresses.map((address) => (
                <option key={address} value={address}>
                  {shortenAddress(address)}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: '1fr 1fr', gap: "40px" }}>
            <div style={{ backgroundColor: '#22252a', padding: '20px', borderRadius: '8px', cursor: 'pointer' }} onClick={() => setModalChart('price')}>
              <h2 style={{ textAlign: 'center', marginBottom: '20px', fontSize: '1.5rem', color: '#8884d8' }}>Price Chart</h2>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#444" />
                  <XAxis dataKey="name" stroke="#999" />
                  <YAxis stroke="#999" />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#333', border: '1px solid #555', borderRadius: '5px' }}
                    labelStyle={{ color: '#fff' }}
                  />
                  <Legend />
                  <Line type="monotone" dataKey="price" stroke="#8884d8" dot={{ r: 3 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            
            <div style={{ backgroundColor: '#22252a', padding: '20px', borderRadius: '8px', cursor: 'pointer' }} onClick={() => setModalChart('rsi')}>
              <h2 style={{ textAlign: 'center', marginBottom: '20px', fontSize: '1.5rem', color: '#82ca9d' }}>RSI Chart</h2>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#444" />
                  <XAxis dataKey="name" stroke="#999" />
                  <YAxis stroke="#999" />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#333', border: '1px solid #555', borderRadius: '5px' }}
                    labelStyle={{ color: '#fff' }}
                  />
                  <Legend />
                  <Line type="monotone" dataKey="rsi" stroke="#82ca9d" dot={{ r: 3 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </main>

      {modalChart && <ChartModal data={chartData} chartType={modalChart} onClose={() => setModalChart(null)} />}
    </div>
  );
}