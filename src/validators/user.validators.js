import { body } from "express-validator";

export const userRegisterValidator = () => {
  return [
    body("username")
      .trim()
      .notEmpty()
      .withMessage("Username is required")
      .isLength({ min: 5 })
      .withMessage("Username must be at least 5 characters long")
      .matches(/^[a-z0-9_]+$/)
      .withMessage("Username must be lowercase and can contain numbers and underscores"),

    body("email")
      .trim()
      .notEmpty()
      .withMessage("Email is required")
      .isEmail()
      .withMessage("Please provide a valid email address"),

    body("password")
      .trim()
      .notEmpty()
      .withMessage("Password is required")
      .isLength({ min: 6 })
      .withMessage("Password must be at least 6 characters long"),

    body("role")
      .notEmpty()
      .withMessage("Role is required")
      .isIn(["user", "admin"])
      .withMessage("Role must be either 'user' or 'admin'"),
  ];
}

export const userLoginValidator = () => {
    return [
        body("email")
            .trim()
            .notEmpty()
            .withMessage("Email field is required")
            .isEmail()
            .withMessage("Email must be in valid format"),
        body("password")
            .trim()
            .notEmpty()
            .withMessage("Password field is required"),
    ]
} 

export const userForgotPasswordValidator = () => {
    return [
        body("email")
            .trim()
            .notEmpty()
            .withMessage("Email field is required")
            .isEmail()
            .withMessage("Email must be in valid format"),
    ]   
}

export const userResetPasswordValidator = () => {
    return [
        body("newPassword")
            .trim()
            .notEmpty()
            .withMessage("newPassword field is required"),
    ]
}

export const userChangePasswordValidator = () => {
    return [
        body("currentPassword")
            .trim()
            .notEmpty()
            .withMessage("currentPassword field is required"),
        body("newPassword")
            .trim()
            .notEmpty()
            .withMessage("newPassword field is required"),
    ]
}