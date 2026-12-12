import { body, param } from 'express-validator';

const emailRule = body('email')
  .exists({ checkFalsy: true }).withMessage('Email is required.')
  .bail().isString().withMessage('Email must be text.')
  .bail().trim().isEmail().withMessage('Enter a valid email address.')
  .bail().isLength({ max: 254 }).withMessage('Email is too long.')
  .normalizeEmail({ gmail_remove_dots: false, gmail_remove_subaddress: false, outlookdotcom_remove_subaddress: false, yahoo_remove_subaddress: false, icloud_remove_subaddress: false })
  .customSanitizer((value) => value.toLowerCase());

const passwordRule = body('password')
  .exists({ checkFalsy: true }).withMessage('Password is required.')
  .bail().isString().withMessage('Password must be text.')
  .bail().isLength({ min: 8, max: 72 }).withMessage('Password must be 8 to 72 characters.')
  .bail().custom((value) => Buffer.byteLength(value, 'utf8') <= 72).withMessage('Password must not exceed 72 bytes.');

export const signupValidator = [
  body('name').exists({ checkFalsy: true }).withMessage('Name is required.')
    .bail().isString().withMessage('Name must be text.')
    .bail().trim().isLength({ min: 2, max: 60 }).withMessage('Name must be between 2 and 60 characters.')
    .matches(/^[\p{L}\p{M} .'-]+$/u).withMessage('Name contains unsupported characters.'),
  emailRule,
  passwordRule,
  body().custom((value) => Object.keys(value).every((key) => ['name', 'email', 'password'].includes(key)))
    .withMessage('Unexpected fields are not allowed.'),
];

export const loginValidator = [
  emailRule,
  body('password').exists({ checkFalsy: true }).withMessage('Password is required.')
    .bail().isString().withMessage('Password must be text.')
    .bail().isLength({ max: 72 }).withMessage('Invalid password.'),
  body().custom((value) => Object.keys(value).every((key) => ['email', 'password'].includes(key)))
    .withMessage('Unexpected fields are not allowed.'),
];

export const profileValidator = [
  body().custom((value) => Object.keys(value).length > 0 && Object.keys(value).every((key) => ['name', 'avatar', 'theme'].includes(key)))
    .withMessage('Only name, avatar and theme can be updated.'),
  body('name').optional().isString().trim().isLength({ min: 2, max: 60 })
    .matches(/^[\p{L}\p{M} .'-]+$/u).withMessage('Enter a valid name.'),
  body('avatar').optional({ nullable: true }).isString().isLength({ max: 2048 })
    .bail().custom((value) => value === '' || (URL.canParse(value) && new URL(value).protocol === 'https:'))
    .withMessage('Avatar must be an HTTPS URL.'),
  body('theme').optional().isIn(['light', 'dark', 'system']).withMessage('Theme must be light, dark or system.'),
];

export const changePasswordValidator = [
  body('currentPassword').exists({ checkFalsy: true }).isString().isLength({ max: 72 }),
  body('newPassword').exists({ checkFalsy: true }).isString().isLength({ min: 8, max: 72 })
    .custom((value) => Buffer.byteLength(value, 'utf8') <= 72).withMessage('New password must be 8 to 72 bytes.'),
  body().custom((value) => Object.keys(value).every((key) => ['currentPassword', 'newPassword'].includes(key)))
    .withMessage('Unexpected fields are not allowed.'),
];

export const googleValidator = [
  body('credential').exists({ checkFalsy: true }).isString().isLength({ min: 20, max: 10000 })
    .withMessage('A valid Google credential is required.'),
  body().custom((value) => Object.keys(value).every((key) => key === 'credential'))
    .withMessage('Unexpected fields are not allowed.'),
];

export const mongoIdValidator = [param('id').isMongoId().withMessage('Invalid resource identifier.')];


export const forgotPasswordValidator = [
  emailRule,
  body().custom((value) => Object.keys(value).every((key) => key === 'email')).withMessage('Unexpected fields are not allowed.'),
];

export const resetPasswordValidator = [
  body('token').exists({ checkFalsy: true }).isString().isLength({ min: 64, max: 64 }).isHexadecimal()
    .withMessage('Invalid password reset token.'),
  body('password').exists({ checkFalsy: true }).isString().isLength({ min: 8, max: 72 })
    .custom((value) => Buffer.byteLength(value, 'utf8') <= 72).withMessage('Password must be 8 to 72 bytes.'),
  body().custom((value) => Object.keys(value).every((key) => ['token', 'password'].includes(key)))
    .withMessage('Unexpected fields are not allowed.'),
];
