const Joi = require('joi');

const createBookingSchema = Joi.object({
  roomId: Joi.string().required(),
  startTime: Joi.date().iso().required(),
  endTime: Joi.date().iso().greater(Joi.ref('startTime')).required()
});

module.exports = { createBookingSchema };
