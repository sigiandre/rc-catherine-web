import { createContext, useContext, useState } from "react";
import http from "../api/http";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("rc_user");
    return saved ? JSON.parse(saved) : null;
  });

  const login = async (usuario, password) => {
    const { data } = await http.post("/Auth/login", { usuario, password });
    localStorage.setItem("rc_token", data.token);
    const sessionUser = {
      trabajadorId: data.trabajadorId,
      nombreCompleto: data.nombreCompleto,
      rol: data.rol,
      expiracion: data.expiracion,
    };
    localStorage.setItem("rc_user", JSON.stringify(sessionUser));
    setUser(sessionUser);
    return sessionUser;
  };

  const logout = () => {
    localStorage.removeItem("rc_token");
    localStorage.removeItem("rc_user");
    setUser(null);
  };

  const hasRole = (...rolesPermitidos) => {
    if (!user?.rol) return false;
    return rolesPermitidos.includes(user.rol);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, hasRole, isAuthenticated: Boolean(user) }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}