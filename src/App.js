import './App.css';
import Navbar from './Components/Navbar/Navbar';
import Sidebar from './Components/Sidebar/Sidebar';
import Dashboard from './Components/Dashboard/Dashboard';
import MenuFood from './Components/MenuFood/MenuFood';
import Offers from './Components/Offers/Offers';
import EventsManagement from './Components/EventsManagement/EventsManagement';
import EventBookingRequests from './Components/EventBookingRequests/EventBookingRequests';
import EventLaunchRequests from './Components/EventLaunchRequests/EventLaunchRequests';
import CafeDetailsManagement from './Components/CafeDetailsManagement/CafeDetailsManagement';
import ReviewsManagement from './Components/ReviewsManagement/ReviewsManagement';
import SettingsManagement from './Components/SettingsManagement/SettingsManagement';
import AdminLogin from './Components/Auth/AdminLogin';
import { useState } from 'react';

const readAdminSession = () => {
  try {
    const token = localStorage.getItem('token')
    const user = JSON.parse(localStorage.getItem('user') || 'null')
    return token && user?.role === 'admin' ? { token, user } : null
  } catch (error) {
    console.error('Failed to read admin session:', error)
    return null
  }
}

function App() {
  const [activePage, setActivePage] = useState('Dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [session, setSession] = useState(readAdminSession);

  const navigateTo = (page) => {
    setActivePage(page);
    setSidebarOpen(false);
  };

  const handleLogin = ({ token, user }) => {
    localStorage.setItem('token', token)
    localStorage.setItem('user', JSON.stringify(user))
    setSession({ token, user })
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setSession(null)
    setActivePage('Dashboard')
  }

  const handleProfileUpdated = (user) => {
    localStorage.setItem('user', JSON.stringify(user))
    setSession((current) => current ? { ...current, user } : current)
  }

  if (!session) {
    return <AdminLogin onLogin={handleLogin} />
  }

  return (
    <div className="admin-app">
      <Navbar
        user={session.user}
        token={session.token}
        onLogout={handleLogout}
        onNavigate={navigateTo}
        onSessionExpired={handleLogout}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((open) => !open)}
      />
      <div className="admin-body">
        <Sidebar
          activePage={activePage}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          onNavigate={navigateTo}
          onLogout={handleLogout}
        />
        {activePage === 'Dashboard' ? (
          <main className="admin-content">
            <Dashboard
              onNavigate={navigateTo}
              token={session.token}
              onSessionExpired={handleLogout}
            />
          </main>
        ) : activePage === 'Add Food' || activePage === 'View Food' ? (
          <main className="admin-content">
            <MenuFood
              activePage={activePage}
              onNavigate={navigateTo}
              token={session.token}
              onSessionExpired={handleLogout}
            />
          </main>
        ) : activePage === 'Add Offer' || activePage === 'View Offers' ? (
          <main className="admin-content">
            <Offers
              activePage={activePage}
              onNavigate={navigateTo}
              token={session.token}
              onSessionExpired={handleLogout}
            />
          </main>
        ) : activePage === 'View Events' ? (
          <main className="admin-content">
            <EventsManagement
              token={session.token}
              onSessionExpired={handleLogout}
            />
          </main>
        ) : activePage === 'Event Requests & Responses' ? (
          <main className="admin-content">
            <EventBookingRequests
              token={session.token}
              onSessionExpired={handleLogout}
            />
          </main>
        ) : activePage === 'Event Launch Requests' ? (
          <main className="admin-content">
            <EventLaunchRequests
              token={session.token}
              onSessionExpired={handleLogout}
            />
          </main>
        ) : activePage === 'Cafe Details' ? (
          <main className="admin-content">
            <CafeDetailsManagement
              token={session.token}
              onSessionExpired={handleLogout}
            />
          </main>
        ) : activePage === 'Food Reviews' || activePage === 'Event Reviews' ? (
          <main className="admin-content">
            <ReviewsManagement
              reviewType={activePage === 'Food Reviews' ? 'food' : 'event'}
              token={session.token}
              onSessionExpired={handleLogout}
            />
          </main>
        ) : activePage === 'Settings' ? (
          <main className="admin-content">
            <SettingsManagement
              user={session.user}
              token={session.token}
              onProfileUpdated={handleProfileUpdated}
              onSessionExpired={handleLogout}
            />
          </main>
        ) : (
          <main className="admin-content">
            <p className="admin-content-eyebrow">CoffeeShot Admin</p>
            <h1>{activePage}</h1>
            <p className="admin-content-description">Manage {activePage.toLowerCase()} from here.</p>
          </main>
        )}
      </div>
    </div>
  );
}

export default App;
