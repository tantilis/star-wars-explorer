/** Route ids must be positive whole numbers; anything else is "not found" without a request. */
export const isValidId = (id) => !!id && /^[1-9]\d*$/.test(id)
