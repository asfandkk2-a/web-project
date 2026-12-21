// Only a stable tutor ID grants access. Legacy name-only records must be linked
// by an administrator rather than guessing at ownership from a name.
function sessionScope(tutor) {
  return { tutorId: tutor._id };
}
module.exports = { sessionScope };
