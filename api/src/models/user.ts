import * as dynamoose from "dynamoose";
import { SchemaType } from "./types";
import { v4 } from "uuid";

const schema = {
  id: {
    type: String,
    hashKey: true,
    default: v4
  },
  // LOGIN
  email_token: {
    type: String,
    index: { global: true },
  },
  issuer: {
    type: String,
    // index: true,
  },
  issuer_id: {
    type: String,
    index: { global: true },
  },
  usuario_id: {
    type: String,
    index: { global: true },
  }
}

const UserModel = dynamoose.model("hak_users", new dynamoose.Schema(schema, { timestamps: true }), {
  create: process.env.NODE_ENV !== "production",
  waitForActive: {
    enabled: false,
    check: { timeout: 180000, frequency: 1000 },
  },
});

export default UserModel

export type User = SchemaType<typeof schema>;