import * as dynamoose from "dynamoose";
import { SchemaType } from "./types";

const schema = {
  division: {
    type: Number,
    hashKey: true,
  },
  mapa: String
}

export default dynamoose.model("hak_divisiones", new dynamoose.Schema(schema, { timestamps: true }), {
  create: process.env.NODE_ENV !== "production",
  waitForActive: {
    enabled: false,
    check: { timeout: 180000, frequency: 1000 },
  },
});

export type Division = SchemaType<typeof schema>;