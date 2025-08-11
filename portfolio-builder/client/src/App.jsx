import { useEffect, useState } from 'react';
import './App.css';
import Login from './components/Login.jsx';
import Editor from './components/Editor.jsx';
import { getAuth, setAuth } from './api.js';

function App() {
  const [{ token, email }, setAuthState] = useState(getAuth());

  useEffect(() => {
    setAuthState(getAuth());
  }, []);

  const handleLoggedIn = ({ token, email }) => {
    setAuth(token, email);
    setAuthState({ token, email });
  };

  const handleLogout = () => {
    setAuth('', '');
    setAuthState({ token: '', email: '' });
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>Portfolio Builder</h1>
        {token && (
          <div className="user-menu">
            <span>{email}</span>
            <button className="ghost" onClick={handleLogout}>Logout</button>
          </div>
        )}
      </header>
      <main className="app-main">
        {!token ? <Login onLogin={handleLoggedIn} /> : <Editor />}
      </main>
      <footer className="app-footer">React + PHP demo</footer>
    </div>
  );
}

export default App;
