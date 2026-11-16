require("dotenv").config();

const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("./database");

const app = express();

const PORT = Number(process.env.PORT) || 3000;
const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET || JWT_SECRET.length < 32) {
  throw new Error("Configura JWT_SECRET con al menos 32 caracteres.");
}

app.use(cors());
app.use(express.json({ limit: "20kb" }));

const correoValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function usuarioPublico(usuario) {
  return {
    id: usuario.id,
    nombre: usuario.nombre,
    correo: usuario.correo,
    fecha_registro: usuario.fecha_registro,
  };
}

function autenticar(req, res, next) {
  const authorization = req.headers.authorization || "";
  const partes = authorization.split(" ");

  if (partes.length !== 2 || partes[0] !== "Bearer" || !partes[1]) {
    return res.status(401).json({
      mensaje: "No se proporcionó un token válido.",
    });
  }

  try {
    const payload = jwt.verify(partes[1], JWT_SECRET, {
      algorithms: ["HS256"],
      issuer: "GymEjercicios",
      audience: "GymEjerciciosApp",
    });

    req.usuarioId = Number(payload.sub);

    if (!Number.isSafeInteger(req.usuarioId)) {
      return res.status(401).json({
        mensaje: "Token inválido.",
      });
    }

    next();
  } catch (error) {
    return res.status(401).json({
      mensaje: "La sesión es inválida o ha expirado.",
    });
  }
}

app.get("/", (req, res) => {
  res.json({
    mensaje: "Backend de GymEjercicios funcionando.",
  });
});

app.post("/api/auth/registro", async (req, res, next) => {
  try {
    const { nombre, correo, password, confirmarPassword } = req.body || {};

    if (
      typeof nombre !== "string" ||
      typeof correo !== "string" ||
      typeof password !== "string" ||
      typeof confirmarPassword !== "string"
    ) {
      return res.status(400).json({
        mensaje: "Todos los campos son obligatorios.",
      });
    }

    const nombreLimpio = nombre.trim();
    const correoLimpio = correo.trim().toLowerCase();

    if (!nombreLimpio || !correoLimpio || !password || !confirmarPassword) {
      return res.status(400).json({
        mensaje: "Todos los campos son obligatorios.",
      });
    }

    if (nombreLimpio.length > 100 || correoLimpio.length > 254) {
      return res.status(400).json({
        mensaje: "El nombre o correo es demasiado largo.",
      });
    }

    if (!correoValido.test(correoLimpio)) {
      return res.status(400).json({
        mensaje: "El formato del correo no es válido.",
      });
    }

    if (password.length < 8 || password.length > 72) {
      return res.status(400).json({
        mensaje: "La contraseña debe tener entre 8 y 72 caracteres.",
      });
    }

    if (password !== confirmarPassword) {
      return res.status(400).json({
        mensaje: "Las contraseñas no coinciden.",
      });
    }

    const existente = db
      .prepare("SELECT id FROM usuarios WHERE correo = ?")
      .get(correoLimpio);

    if (existente) {
      return res.status(409).json({
        mensaje: "Este correo ya está registrado.",
      });
    }

    const hash = await bcrypt.hash(password, 12);

    const resultado = db
      .prepare(
        `
      INSERT INTO usuarios (nombre, correo, password_hash)
      VALUES (?, ?, ?)
    `,
      )
      .run(nombreLimpio, correoLimpio, hash);

    const usuario = db
      .prepare(
        `
      SELECT id, nombre, correo, fecha_registro
      FROM usuarios WHERE id = ?
    `,
      )
      .get(resultado.lastInsertRowid);

    return res.status(201).json({
      mensaje: "Usuario registrado correctamente.",
      usuario: usuarioPublico(usuario),
    });
  } catch (error) {
    if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
      return res.status(409).json({
        mensaje: "Este correo ya está registrado.",
      });
    }

    next(error);
  }
});

app.post("/api/auth/login", async (req, res, next) => {
  try {
    const { correo, password } = req.body || {};

    if (
      typeof correo !== "string" ||
      typeof password !== "string" ||
      !correo.trim() ||
      !password
    ) {
      return res.status(400).json({
        mensaje: "Ingresa tu correo y contraseña.",
      });
    }

    const usuario = db
      .prepare(
        `
      SELECT * FROM usuarios WHERE correo = ?
    `,
      )
      .get(correo.trim().toLowerCase());

    if (!usuario) {
      return res.status(401).json({
        mensaje: "Correo o contraseña incorrectos.",
      });
    }

    const correcta = await bcrypt.compare(password, usuario.password_hash);

    if (!correcta) {
      return res.status(401).json({
        mensaje: "Correo o contraseña incorrectos.",
      });
    }

    const token = jwt.sign({}, JWT_SECRET, {
      subject: String(usuario.id),
      expiresIn: "7d",
      algorithm: "HS256",
      issuer: "GymEjercicios",
      audience: "GymEjerciciosApp",
    });

    return res.status(200).json({
      mensaje: "Inicio de sesión correcto.",
      token,
      usuario: usuarioPublico(usuario),
    });
  } catch (error) {
    next(error);
  }
});

app.get("/api/auth/perfil", autenticar, (req, res) => {
  const usuario = db
    .prepare(
      `
    SELECT id, nombre, correo, fecha_registro
    FROM usuarios WHERE id = ?
  `,
    )
    .get(req.usuarioId);

  if (!usuario) {
    return res.status(401).json({
      mensaje: "La sesión ya no es válida.",
    });
  }

  return res.status(200).json({
    usuario: usuarioPublico(usuario),
  });
});

app.use((req, res) => {
  res.status(404).json({
    mensaje: "Ruta no encontrada.",
  });
});

app.use((error, req, res, next) => {
  console.error("Error del servidor:", error.message);

  if (error instanceof SyntaxError && error.status === 400) {
    return res.status(400).json({
      mensaje: "El JSON enviado no es válido.",
    });
  }

  return res.status(500).json({
    mensaje: "Ocurrió un error interno del servidor.",
  });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Servidor funcionando en http://localhost:${PORT}`);
});
