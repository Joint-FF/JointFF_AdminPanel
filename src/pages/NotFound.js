import React from "react";
import { Link } from "react-router-dom";
import { FiArrowLeft } from "react-icons/fi";

export default function NotFound() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="card text-center max-w-sm">
        <p className="text-6xl font-extrabold bg-gradient-to-br from-brand-600 to-ocean-600 bg-clip-text text-transparent">
          404
        </p>
        <h1 className="text-xl font-bold text-gray-800 mt-2">Page not found</h1>
        <p className="text-sm text-gray-500 mt-1">
          The page you are looking for doesn't exist.
        </p>
        <Link to="/dashboard" className="btn-primary mt-4 w-full justify-center">
          <FiArrowLeft /> Back to Dashboard
        </Link>
      </div>
    </div>
  );
}
