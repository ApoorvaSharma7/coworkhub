const ROLES = {
  OWNER: 'owner',
  USER: 'member',
  ADMIN: 'admin',
};

const ROOM_TYPES = {
  DESK: 'desk',
  MEETING_ROOM: 'meeting_room',
};

const BOOKING_STATUS = {
  CONFIRMED: 'confirmed',
  CANCELLED: 'cancelled',
  COMPLETED: 'completed',
};

const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL_SERVER_ERROR: 500,
};

module.exports = {
  ROLES,
  ROOM_TYPES,
  BOOKING_STATUS,
  HTTP_STATUS,
};
