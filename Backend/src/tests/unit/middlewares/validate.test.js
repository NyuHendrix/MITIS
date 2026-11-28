const Joi = require('joi');
const validate = require('../../../src/middlewares/validate');

describe('middleware validate', () => {
  const schema = Joi.object({ nombre: Joi.string().required() });

  test('debe llamar a next() si el body es válido', () => {
    const req = { body: { nombre: 'Producto' } };
    const res = {};
    const next = jest.fn();
    validate(schema)(req, res, next);
    expect(next).toHaveBeenCalled();
  });

  test('debe responder 400 si el body es inválido', () => {
    const req = { body: {} };
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    const next = jest.fn();
    validate(schema)(req, res, next);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(next).not.toHaveBeenCalled();
  });
});