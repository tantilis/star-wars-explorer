// Route-parameter check shared by the detail pages (pages layer). No dependencies.
// Rejecting a bad id here means "/films/abc" shows Not Found without any request.

/**
 * Whether a route id is a positive whole number with no leading zero ("1", "42").
 * @param {string | undefined} id the `:id` route parameter
 * @returns {boolean} false for undefined, "", "0", "01", "abc", "1.5"
 */
export const isValidId = (id) => !!id && /^[1-9]\d*$/.test(id)
