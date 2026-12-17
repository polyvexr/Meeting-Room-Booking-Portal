import { NavLink, useNavigate } from 'react-router-dom';
import { getRoleHomePath, useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;

  function handleLogout() {
    logout();
    navigate('/login');
  }

  const roleLabel =
    user.role === 'FACILITIES_MANAGER'
      ? 'Facilities Manager'
      : user.role === 'ADMIN'
      ? 'Admin'
      : 'Employee';

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="navbar-left">
          <NavLink to={getRoleHomePath(user.role)} className="brand-link">
            Meeting Room Portal
          </NavLink>

          <nav className="nav-links">
            {user.role === 'EMPLOYEE' && (
              <>
                <NavLink to="/employee" end className="nav-link">
                  Dashboard
                </NavLink>
                <NavLink to="/employee/rooms" className="nav-link">
                  Browse Rooms
                </NavLink>
                <NavLink to="/employee/bookings" className="nav-link">
                  My Bookings
                </NavLink>
              </>
            )}

            {user.role === 'FACILITIES_MANAGER' && (
              <NavLink to="/facilities" end className="nav-link">
                Building Bookings
              </NavLink>
            )}

            {user.role === 'ADMIN' && (
              <>
                <NavLink to="/admin" end className="nav-link">
                  Overview
                </NavLink>
                <NavLink to="/admin/buildings" className="nav-link">
                  Buildings
                </NavLink>
                <NavLink to="/admin/floors" className="nav-link">
                  Floors
                </NavLink>
                <NavLink to="/admin/rooms" className="nav-link">
                  Rooms
                </NavLink>
                <NavLink to="/admin/bookings" className="nav-link">
                  All Bookings
                </NavLink>
                <NavLink to="/admin/facilities-managers" className="nav-link">
                  Facilities Managers
                </NavLink>
              </>
            )}
          </nav>
        </div>

        <div className="navbar-right">
          <span className="user-pill">
            {user.name} <span className="muted-text">({roleLabel})</span>
          </span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
            Log Out
          </button>
        </div>
      </div>
    </header>
  );
}
