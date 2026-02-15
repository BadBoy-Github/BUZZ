import { useState } from "react";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import Chat from "./components/Chat";
import Login from "./pages/Login";
import Register from "./pages/Register";

function AppContent() {
  const { isAuthenticated, loading } = useAuth();
  const [showRegister, setShowRegister] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center">
        <div className="flex gap-1.5 mb-3">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="w-2 h-2 rounded-full bg-indigo-500"
              style={{
                animation: `bounce-dot 1.4s ease-in-out ${i * 0.2}s infinite`,
              }}
            />
          ))}
        </div>
        <p className="text-white/50">Loading…</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    if (showRegister) {
      return <Register onSwitchToLogin={() => setShowRegister(false)} />;
    }
    return <Login onSwitchToRegister={() => setShowRegister(true)} />;
  }

  return <Chat />;
}

function App() {
  return (
    <AuthProvider>
      <div className="w-full h-full min-h-screen flex">
        <AppContent />
      </div>
    </AuthProvider>
  );
}

export default App;
