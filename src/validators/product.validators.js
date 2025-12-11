import { body } from "express-validator";

export const productValidator = () => {
    return [
        body("name")
            .trim()
            .notEmpty()
            .withMessage("Product Name is required")
            .isLength({min:3})
            .withMessage("Username must be at least 3 character"),
        body("description")
            .trim()
            .notEmpty()
            .withMessage("Description field is required"),
        body("price")
            .trim()
            .notEmpty()
            .withMessage("Price field is required")
            .isInt({gt:0})
            .withMessage("Price must be greater than 0"),
        body("sku")
            .trim()
            .notEmpty()
            .withMessage("SKU is required")
            .isUppercase()
            .withMessage("SKU must be in Uppercase"),
    ]
}