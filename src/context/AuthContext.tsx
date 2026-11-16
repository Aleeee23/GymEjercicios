import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useState,
} from "react";
import {
    iniciarSesion as loginAPI,
    obtenerPerfil,
    Usuario,
} from "../services/api";
import { eliminarToken, guardarToken, obtenerToken } from "../services/sesion";

type AuthContextType = {
  usuario: Usuario | null;
  token: string | null;
  cargando: boolean;
  login: (correo: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  actualizarPerfil: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let activo = true;

    async function restaurarSesion() {
      try {
        const tokenGuardado = await obtenerToken();

        if (!tokenGuardado) return;

        const respuesta = await obtenerPerfil(tokenGuardado);

        if (activo) {
          setToken(tokenGuardado);
          setUsuario(respuesta.usuario);
        }
      } catch {
        await eliminarToken().catch(() => {});
      } finally {
        if (activo) setCargando(false);
      }
    }

    restaurarSesion();

    return () => {
      activo = false;
    };
  }, []);

  const login = useCallback(async (correo: string, password: string) => {
    const respuesta = await loginAPI(correo, password);

    await guardarToken(respuesta.token);

    setToken(respuesta.token);
    setUsuario(respuesta.usuario);
  }, []);

  const logout = useCallback(async () => {
    await eliminarToken();
    setToken(null);
    setUsuario(null);
  }, []);

  const actualizarPerfil = useCallback(async () => {
    if (!token) {
      throw new Error("No hay una sesión activa.");
    }

    const respuesta = await obtenerPerfil(token);
    setUsuario(respuesta.usuario);
  }, [token]);

  return (
    <AuthContext.Provider
      value={{
        usuario,
        token,
        cargando,
        login,
        logout,
        actualizarPerfil,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const contexto = useContext(AuthContext);

  if (!contexto) {
    throw new Error("useAuth debe utilizarse dentro de AuthProvider.");
  }

  return contexto;
}
