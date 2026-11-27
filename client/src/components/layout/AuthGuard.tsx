import React from "react";
import { Outlet } from "react-router-dom";

export const AuthGuard: React.FC = () => {
  // Signin/Signup disabled during development - allow immediate access to all pages
  return <Outlet />;
};
