import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import LandingPage from './pages/LandingPage';
import Login from './pages/Login';
import ProductCatalogue from './pages/ProductCatalogue';
import SignUp from './pages/SignUp';
import ProductDetails from './pages/user/ProductDetails';
import ProfileQuestionnaire from './pages/user/ProfileQuestionnaire';
import UserHome from './pages/user/UserHome';
import UserProducts from './pages/user/UserProducts';
import UserProfile from './pages/user/UserProfile';
import './App.css';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public Website Routes (Preserved Unchanged) */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/products/skin-care" element={<Navigate to="/products/face-care" replace />} />
          <Route path="/products/:categorySlug" element={<ProductCatalogue />} />
          <Route path="/signup" element={<SignUp />} />
          <Route path="/login" element={<Login />} />

          {/* Authenticated User Routes */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <UserHome />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/profile"
            element={
              <ProtectedRoute>
                <UserProfile />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/profile/edit"
            element={
              <ProtectedRoute>
                <ProfileQuestionnaire />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/products"
            element={
              <ProtectedRoute>
                <UserProducts categorySlug="all" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/products/face-care"
            element={
              <ProtectedRoute>
                <UserProducts categorySlug="face-care" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/products/hair-care"
            element={
              <ProtectedRoute>
                <UserProducts categorySlug="hair-care" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/products/body-care"
            element={
              <ProtectedRoute>
                <UserProducts categorySlug="body-care" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/products/:productId"
            element={
              <ProtectedRoute>
                <ProductDetails />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
