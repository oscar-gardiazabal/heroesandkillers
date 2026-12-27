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
  for (const key in req.query) {
    console.log("key", key, indexes.includes(key))
    if (indexes.includes(key)) {
      const value = req.query[key];

      if (value.includes("%")) {
        scan.where(key).contains(value.replace(/%/g, ""));
      } else {
        const values = [value];
        if (Number(value)) values.unshift(Number(value));
        scan.where(key).in(values);
      }
    }
  }

  // if (req.query.with) {
  //   options.include = options.include || [];
  //   const values = req.query.with.split(",");
  //   for (const value of values) {
  //     options.include.push(value);
  //   }
  // }

  let attributes = req.query.attributes || req.query.attrs || req.query.pluck;
  if (attributes && req.query.orderBy) {
    attributes = attributes ? attributes + "," + req.query.orderBy : req.query.orderBy;
  }

  if (attributes) {
    let attrs = attributes.split(",");
    attrs = attrs.map((attr) => {
      return attr.replace(/^-/g, '');
    });
    scan.attributes(attrs);
  }

  // // COMPLEX 'where' ARRAYS
  // if (req.query.where) {
  //   let where = "";
  //   try {
  //     where = JSON.parse(req.query.where);
  //   } catch (e) {
  //     //
  //   }

  //   if (where) {
  //     Object.assign(options.where, where);
  //   } else {
  //     const values = req.query.where.split(",");
  //     options.where[values[0]] = values[1];
  //   }
  // }

  // if (req.query.orWhere) {
  //   const orWhere = JSON.parse(req.query.orWhere);

  //   options.where[Op.or] = options.where[Op.or] || [];

  //   for (const q of orWhere) {
  //     const or = {};
  //     or[q[0]] = q[1];
  //     options.where[Op.or].push(or)
  //   }
  // }

  // if (req.query.groupBy) {
  //   let group = "";
  //   try {
  //     group = JSON.parse(req.query.groupBy);
  //   } catch (e) {
  //     //
  //   }

  //   if (group) {
  //     options.group = group;
  //   } else {
  //     const values = req.query.groupBy.split(",");
  //     options.group = values;
  //   }
  // }

  // if (req.query.limit) {
  //   options.limit = Number(req.query.limit);
  // }

  // if (req.query.offset) {
  //   options.offset = Number(req.query.offset);
  // }

  // const aggr = req.query.aggr || req.query.aggregate;

  // //first, count, sum, max..
  // if (aggr) {
  //   if ("first" == aggr) {
  //     return model.findOne(options);
  //   }

  //   if ("last" == aggr) {
  //     options.order = options.order || [];
  //     options.order = ['created_at', 'DESC'];
  //     return model.findOne(options);
  //   }
  // }

  // const result = await model.findAll(options);
  let result = await scan.exec();

  // ORDER
  const orderBy = "" + (req.query.orderBy || req.query.orderby);
  if (orderBy) {
    const orders = orderBy.split(",");

    for (const order of orders) {
      if ("-" == order[0]) {
        const cleanOrder = order.substring(1);
        result = result.sort((a, b) => {
          return (b[cleanOrder] || 0) - (a[cleanOrder] || 0);
        })
      } else {
        result = result.sort((a, b) => {
          return (a[order] || 0) - (b[order] || 0);
        })
      }
    }
  }

  if (req.query.pluck) {
    return map(result, req.query.pluck);
  }

  if (req.query.keyBy) {
    return keyBy(result, req.query.keyBy);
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