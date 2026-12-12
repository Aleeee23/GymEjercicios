import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useState,
} from "react";

import {
  DatosPerfil,
  editarPerfil,
  eliminarFotoPerfil,
  guardarFotoPerfil,
  iniciarSesion,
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
  guardarPerfil: (datos: DatosPerfil) => Promise<void>;
  guardarFoto: (foto: string) => Promise<void>;
  eliminarFoto: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);

  const [token, setToken] = useState<string | null>(null);

  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    async function cargarSesion() {
      try {
        const tokenGuardado = await obtenerToken();

        if (!tokenGuardado) return;

        const respuesta = await obtenerPerfil(tokenGuardado);

        setToken(tokenGuardado);
        setUsuario(respuesta.usuario);
      } catch {
        setToken(null);
        setUsuario(null);
        await eliminarToken();
      } finally {
        setCargando(false);
      }
    }

    void cargarSesion();
  }, []);

  async function login(correo: string, password: string) {
    const respuesta = await iniciarSesion(correo, password);

    await guardarToken(respuesta.token);

    setToken(respuesta.token);
    setUsuario(respuesta.usuario);
  }

  async function logout() {
    await eliminarToken();

    setToken(null);
    setUsuario(null);
  }

  async function actualizarPerfil() {
    if (!token) {
      throw new Error("No hay una sesión activa.");
    }

    const respuesta = await obtenerPerfil(token);

    setUsuario(respuesta.usuario);
  }

  async function guardarPerfil(datos: DatosPerfil) {
    if (!token) {
      throw new Error("No hay una sesión activa.");
    }

    const respuesta = await editarPerfil(token, datos);

    setUsuario(respuesta.usuario);
  }

  async function guardarFoto(foto: string) {
    if (!token) {
      throw new Error("No hay una sesión activa.");
    }

    const respuesta = await guardarFotoPerfil(token, foto);

    setUsuario(respuesta.usuario);
  }

  async function eliminarFoto() {
    if (!token) {
      throw new Error("No hay una sesión activa.");
    }

    const respuesta = await eliminarFotoPerfil(token);

    setUsuario(respuesta.usuario);
  }

  return (
    <AuthContext.Provider
      value={{
        usuario,
        token,
        cargando,
        login,
        logout,
        actualizarPerfil,
        guardarPerfil,
        guardarFoto,
        eliminarFoto,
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
