import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import ProtectedRoute from './components/common/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';

import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';

import DoctorListPage from './pages/admin/DoctorListPage';
import CreateDoctorPage from './pages/admin/CreateDoctorPage';
import ManageDoctorPage from './pages/admin/ManageDoctorPage';

import FindDoctorsPage from './pages/patient/FindDoctorsPage';
import AppointmentHistoryPage from './pages/patient/AppointmentHistoryPage';

import TodaysAppointmentsPage from './pages/doctor/TodaysAppointmentsPage';
import AppointmentDetailPage from './pages/doctor/AppointmentDetailPage';

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={`/${user.role.toLowerCase()}`} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
        <Route element={<DashboardLayout />}>
          <Route path="/admin" element={<DoctorListPage />} />
          <Route path="/admin/create-doctor" element={<CreateDoctorPage />} />
          <Route path="/admin/doctors/:doctorId" element={<ManageDoctorPage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['PATIENT']} />}>
        <Route element={<DashboardLayout />}>
          <Route path="/patient" element={<FindDoctorsPage />} />
          <Route path="/patient/history" element={<AppointmentHistoryPage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['DOCTOR']} />}>
        <Route element={<DashboardLayout />}>
          <Route path="/doctor" element={<TodaysAppointmentsPage />} />
          <Route path="/doctor/appointments/:appointmentId" element={<AppointmentDetailPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
