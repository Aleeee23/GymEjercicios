import { Platform } from "react-native";

const API_URL =
  process.env.EXPO_PUBLIC_API_URL ||
  (Platform.OS === "android"
    ? "http://10.0.2.2:3000"
    : "http://localhost:3000");

export type Usuario = {
  id: number;
  nombre: string;
  correo: string;
  fecha_registro: string;
};

type RespuestaAuth = {
  mensaje: string;
  token: string;
  usuario: Usuario;
};

async function peticion<T>(
  ruta: string,
  opciones: RequestInit = {},
): Promise<T> {
  let respuesta: Response;

  try {
    respuesta = await fetch(`${API_URL}${ruta}`, {
      ...opciones,
      headers: {
        "Content-Type": "application/json",
        ...opciones.headers,
      },
    });
  } catch {
    throw new Error(
      "No se pudo conectar con el servidor. Comprueba que el backend esté funcionando.",
    );
  }

  const datos = await respuesta.json().catch(() => ({}));

  if (!respuesta.ok) {
    throw new Error(
      datos.mensaje || `Error del servidor (${respuesta.status}).`,
    );
  }

  return datos as T;
}

export async function registrarUsuario(
  nombre: string,
  correo: string,
  password: string,
  confirmarPassword: string,
) {
  return peticion<{ mensaje: string; usuario: Usuario }>("/api/auth/registro", {
    method: "POST",
    body: JSON.stringify({
      nombre,
      correo,
      password,
      confirmarPassword,
    }),
  });
}

export async function iniciarSesion(correo: string, password: string) {
  return peticion<RespuestaAuth>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ correo, password }),
  });
}

export async function obtenerPerfil(token: string) {
  return peticion<{ usuario: Usuario }>("/api/auth/perfil", {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}
