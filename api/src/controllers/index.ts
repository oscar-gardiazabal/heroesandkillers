import { ModelType } from "dynamoose/dist/General";
import { Document } from "dynamoose/dist/Document";
import { Scan, Query } from "dynamoose/dist/DocumentRetriever";

import keyBy from 'lodash/keyBy';
import map from 'lodash/map';

export async function query(model: ModelType<Document>, req, query?: Query) {
  query = query || model.query();
  return scan(model, req, query);
};

// export async function scan(model: ModelType<Document>, req, opts?: any) {
export async function scan(model: ModelType<Document>, req, scan?: Scan | Query) {

  const indexes = Object.keys(model.schemas[0].schemaObject);

  // for (const key in req.query) {
  //   if (!rawAttributes[key] || !req.query[key]) {
  //     continue;
  //   }

  //   const value = req.query[key];
  //   if (!value || "string" != typeof value) {
  //     continue;
  //   }

  //   options.where[key] = options.where[key] || {};

  //   const values = value.split(",");

  //   if (values.length > 1) {
  //     options.where[key] = values;

  //   } else if (value) {
  //     if (">" == value[0]) {
  //       options.where[key][Op.gt] = value.substring(1);
  //     } else if ("<" == value[0]) {
  //       options.where[key][Op.lt] = value.substring(1);
  //     } else if ("-" == value[0]) {
  //       options.where[key][Op.notLike] = value.substring(1);
  //     } else if ("null" == value.toLowerCase()) {
  //       options.where[key][Op.is] = null;
  //     } else if (Number(value)) {
  //       options.where[key] = value;
  //     } else {
  //       options.where[key][Op.like] = value;
  //     }
  //   }
  // }

  // const where = {}
  // for (const key in req.query) {
  //   // where[key] = {
  //   //   contains: req.query[key]
  //   // }
  //   where[key] = {
  //     eq: req.query[key]
  //   }
  // }
  // console.log("where", JSON.stringify(where));
  // const scan = model.scan(where);

  scan = scan || model.scan();
  const queryParams = (req && req.query) || {};
  const rawOrderParam = queryParams.orderBy || queryParams.orderby;
  const orderBy = typeof rawOrderParam === "string" ? rawOrderParam.trim() : "";

  for (const key in queryParams) {
    if (indexes.includes(key)) {
      const rawValue = queryParams[key];
      const value = Array.isArray(rawValue) ? String(rawValue[0] || "") : typeof rawValue === "string" ? rawValue : "";
      if (value === "" && rawValue === undefined) {
        continue;
      }

      if (value.includes("%")) {
        scan.where(key).contains(value.replace(/%/g, ""));
      } else {
        const values: any[] = [value];
        if (value.trim() !== "" && !Number.isNaN(Number(value))) {
          values.unshift(Number(value));
        }
        scan.where(key).in(values);
      }
    }
  }

  let attributesRaw = queryParams.attributes || queryParams.attrs || queryParams.pluck;
  let attributes = typeof attributesRaw === "string" ? attributesRaw : "";
  if (attributes && orderBy) {
    attributes = attributes + "," + orderBy;
  }

  if (attributes) {
    let attrs = attributes
      .split(",")
      .map((attr) => attr.trim().replace(/^-/g, ""))
      .filter(Boolean);
    if (attrs.length) {
      scan.attributes(Array.from(new Set(attrs)));
    }
  }

  let result = await (scan as any).all().exec();

  // ORDER
  if (orderBy) {
    const orders = orderBy.split(",").map((o) => o.trim()).filter(Boolean);

    for (const order of orders) {
      const desc = "-" === order[0];
      const field = desc ? order.substring(1) : order;
      result = result.sort((a, b) => {
        const va = a[field];
        const vb = b[field];
        if (typeof va === "string" && typeof vb === "string") {
          return desc ? vb.localeCompare(va) : va.localeCompare(vb);
        }
        const na = Number(va) || 0;
        const nb = Number(vb) || 0;
        return desc ? nb - na : na - nb;
      });
    }
  }

  if (typeof queryParams.pluck === "string" && queryParams.pluck) {
    return map(result, queryParams.pluck);
  }

  if (typeof queryParams.keyBy === "string" && queryParams.keyBy) {
    return keyBy(result, queryParams.keyBy);
  }

  return result || [];
}

// // function attrPush(attributes: FindAttributeOptions, attr: string | ProjectionAlias) {
// function attrPush(attributes: FindAttributeOptions, attr: any) {
//   if (Array.isArray(attributes)) {
//     attributes.push(attr);
//   } else {
//     attributes.include = attributes.include || [];
//     attributes.include.push(attr);
//   }
// }