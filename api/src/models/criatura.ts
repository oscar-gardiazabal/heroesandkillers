import * as dynamoose from "dynamoose";
import { SchemaType } from "./types";
import { v4 } from "uuid";

const schema = {
  id: {
    type: String,
    hashKey: true,
    default: v4
  },
  usuario: {
    type: String,
    index: { global: true },
    default: ""
  },
  nombre: {
    type: String,
    required: true
  },
  apodo: {
    type: String,
  },
  aspecto: {
    type: String,
    required: true
  },
  sexo: {
    type: Number,
    index: { global: true },
    required: true,
  },
  raza: {
    type: String,
    index: { global: true },
    required: true,
  },
  elemento: {
    type: String,
    index: { global: true },
  },
  mutacion: {
    type: String,
    index: { global: true },
  },
  clases: String,
  fuerza: {
    type: Number,
    index: { global: true },
    required: true,
  },
  magia: {
    type: Number,
    index: { global: true },
    required: true,
  },
  agilidad: {// velocidad + velocidad de ataque
    type: Number,
    index: { global: true },
    required: true,
  },
  reflejos: {// probabilidad de golpear / esquivar
    type: Number,
    index: { global: true },
    required: true,
  },
  constitucion: {
    type: Number,
    index: { global: true },
    required: true,
  },
  defensa: {
    type: Number,
    index: { global: true },
    required: true,
  },
  reaccion: {
    type: Number,
    index: { global: true },
    required: true,
  },
  media: {
    type: Number,
    index: { global: true },
  },
  xp: Number,
  frescura: Number,
  moral: Number,
  edad: {
    type: Number,
    index: { global: true },
  },
  evolucion: String,
  historial: String,
  bajas: Number,
  muertes: Number,
  batallas: Number,
  precio: {
    type: Number,
    index: { global: true },
  },
  user: {
    type: String,
    index: { global: true },
  },
  lvl: {
    type: Number,
    index: { global: true },
  },
  actitud: String,
  clase: {
    type: String,
    index: { global: true },
  },
  x: Number,
  y: Number,
  esAcademia: {
    type: Number,
    default: 0,
  },
  destapes: String,
}

const CriaturaModel = dynamoose.model("hak_criaturas", new dynamoose.Schema(schema, { timestamps: true }), {
  create: process.env.NODE_ENV !== "production",
  waitForActive: {
    enabled: false,
    check: { timeout: 180000, frequency: 1000 },
  },
});

export default CriaturaModel

export type Criatura = SchemaType<typeof schema>;