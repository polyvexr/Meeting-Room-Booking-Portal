import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider, getRoleHomePath, useAuth } from './context/AuthContext';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import EmployeeDashboardPage from './pages/EmployeeDashboardPage';
import BrowseRoomsPage from './pages/BrowseRoomsPage';
import RoomDetailsPage from './pages/RoomDetailsPage';
import MyBookingsPage from './pages/MyBookingsPage';
import BookingDetailsPage from './pages/BookingDetailsPage';
import FacilitiesDashboardPage from './pages/FacilitiesDashboardPage';
import AdminOverviewPage from './pages/AdminOverviewPage';
import AdminBuildingsPage from './pages/AdminBuildingsPage';
import AdminFloorsPage from './pages/AdminFloorsPage';
import AdminRoomsPage from './pages/AdminRoomsPage';
import AdminBookingsPage from './pages/AdminBookingsPage';
import AdminFacilitiesManagersPage from './pages/AdminFacilitiesManagersPage';

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="page-container">
        <p className="muted-text">Loading...</p>
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={getRoleHomePath(user.role)} replace />;
}

function AppRoutes() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<HomeRedirect />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Employee Routes */}
        <Route
          path="/employee"
          element={
            <ProtectedRoute allowedRoles={['EMPLOYEE']}>
              <EmployeeDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/employee/rooms"
          element={
            <ProtectedRoute allowedRoles={['EMPLOYEE']}>
              <BrowseRoomsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/employee/rooms/:id"
          element={
            <ProtectedRoute allowedRoles={['EMPLOYEE']}>
              <RoomDetailsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/employee/bookings"
          element={
            <ProtectedRoute allowedRoles={['EMPLOYEE']}>
              <MyBookingsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/employee/bookings/:id"
          element={
            <ProtectedRoute allowedRoles={['EMPLOYEE']}>
              <BookingDetailsPage />
            </ProtectedRoute>
          }
        />

        {/* Facilities Manager Route */}
        <Route
          path="/facilities"
          element={
            <ProtectedRoute allowedRoles={['FACILITIES_MANAGER']}>
              <FacilitiesDashboardPage />
            </ProtectedRoute>
          }
        />

        {/* Admin Routes */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <AdminOverviewPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/buildings"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <AdminBuildingsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/floors"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <AdminFloorsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/rooms"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <AdminRoomsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/bookings"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <AdminBookingsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/facilities-managers"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <AdminFacilitiesManagersPage />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<HomeRedirect />} />
      </Routes>
    </>
  );
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
