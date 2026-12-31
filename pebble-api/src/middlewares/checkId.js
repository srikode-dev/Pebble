import { id as idSchema } from "../validators/common.js";

/** Runs before any route with :id, so a broken id gives a clear 400 instead of a crash */
const checkId = (req, res, next, id) => {
  idSchema.parse(id);
  next();
};

export default checkId;
