import React, { useState } from 'react';
import './App.css';
import { isLoggedIn } from './api';
import AuthPage from './components/AuthPage';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import DashboardPage from './components/DashboardPage';

export default function App() {
  const [auth, setAuth] = useState(isLoggedIn()); // persist login across refresh
  const [page, setPage] = useState('home');

  if (!auth) {
    return <AuthPage onAuth={() => setAuth(true)} />;
  }

  return (
    <div className="app">
      <Navbar onLaunch={() => setPage('app')} onHome={() => setPage('home')} page={page} />
      {page === 'home' ? (
        <Hero onLaunch={() => setPage('app')} />
      ) : (
        <DashboardPage onLogout={() => { setAuth(false); setPage('home'); }} />
      )}
    </div>
  );
}
