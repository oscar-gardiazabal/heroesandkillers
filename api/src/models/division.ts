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
  // update: true,
  // create: true,
});

export type Division = SchemaType<typeof schema>;