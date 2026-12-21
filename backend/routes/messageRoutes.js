const express = require('express');
const Message = require('../models/Message');
const { adminOnly } = require('../middleware/auth');
const router = express.Router();
router.use(adminOnly);
router.get('/', async (req,res) => {
  try { res.json(await Message.find().sort({createdAt:-1})); }
  catch { res.status(503).json({message:'Could not fetch messages.'}); }
});
router.post('/', async (req,res) => {
  try { res.status(201).json(await Message.create({to:req.body.to,text:req.body.text})); }
  catch { res.status(400).json({message:'Could not create message.'}); }
});
router.delete('/:id', async (req,res) => {
  try {
    if (!await Message.findByIdAndDelete(req.params.id)) return res.status(404).json({message:'Message not found.'});
    res.json({message:'Message deleted.'});
  } catch { res.status(400).json({message:'Could not delete message.'}); }
});
module.exports = router;
