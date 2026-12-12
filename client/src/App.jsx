import AnalyticsDashboard from "./charts/AnalyticsDashboard";

function App() {
  return (
    <div style={{
      padding: "25px",
      background: "#f8fafc",
      minHeight: "100vh"
    }}>
      <AnalyticsDashboard useMockData />
    </div>
  );
}

export default App;