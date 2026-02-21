const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');
const { TeamMember, User, Subscription } = require('../models');
const emailService = require('../services/emailService');
const { AppError } = require('../middleware/errorHandler');

exports.getTeam = async (req, res) => {
  // Check business plan
  const sub = req.user?.subscription;
  if (!sub?.features?.team_accounts && sub?.plan !== 'business') {
    throw new AppError('Team accounts require the Business plan', 403);
  }

  const members = await TeamMember.findAll({
    where: { owner_id: req.userId },
    include: [{ model: User, as: 'member', attributes: ['id', 'first_name', 'last_name', 'email', 'avatar', 'last_login_at'] }],
    order: [['created_at', 'ASC']],
  });

  res.json({ success: true, data: members });
};

exports.invite = async (req, res) => {
  const sub = req.user?.subscription;
  if (!sub?.features?.team_accounts && sub?.plan !== 'business') {
    throw new AppError('Team accounts require the Business plan', 403);
  }

  const { email, role = 'staff', permissions } = req.body;
  const business = req.user?.businessProfile;

  // Check if already a member
  const existing = await TeamMember.findOne({ where: { owner_id: req.userId, email } });
  if (existing) throw new AppError('This person is already a team member or has a pending invite', 409);

  const inviteToken = uuidv4();
  const inviteExpires = new Date(Date.now() + 48 * 3600000); // 48 hours

  const member = await TeamMember.create({
    owner_id: req.userId,
    email,
    role,
    permissions: permissions || undefined,
    invite_token: inviteToken,
    invite_expires_at: inviteExpires,
    status: 'pending',
  });

  const inviteUrl = `${process.env.FRONTEND_URL}/team/accept?token=${inviteToken}`;
  await emailService.sendTeamInvite({
    to: email,
    ownerName: `${req.user.first_name} ${req.user.last_name}`,
    businessName: business?.business_name || 'SmartInvoice',
    role,
    inviteUrl,
  });

  res.status(201).json({ success: true, message: 'Team invitation sent', data: member });
};

exports.acceptInvite = async (req, res) => {
  const { token, password, first_name, last_name } = req.body;

  const member = await TeamMember.findOne({
    where: { invite_token: token, status: 'pending' },
  });

  if (!member || !member.invite_expires_at || member.invite_expires_at < new Date()) {
    throw new AppError('Invalid or expired invitation', 400);
  }

  // Find or create user
  let user = await User.findOne({ where: { email: member.email } });
  if (!user) {
    const { BusinessProfile, Subscription } = require('../models');
    user = await User.create({
      first_name: first_name || 'Team',
      last_name: last_name || 'Member',
      email: member.email,
      password,
      email_verified: true,
      email_verified_at: new Date(),
    });
  }

  await member.update({
    user_id: user.id,
    status: 'active',
    invite_token: null,
    invite_expires_at: null,
    joined_at: new Date(),
  });

  res.json({ success: true, message: 'Team invitation accepted' });
};

exports.updateMember = async (req, res) => {
  const member = await TeamMember.findOne({ where: { id: req.params.id, owner_id: req.userId } });
  if (!member) throw new AppError('Team member not found', 404);

  const { role, permissions, status } = req.body;
  await member.update({ role, permissions, status });

  res.json({ success: true, message: 'Team member updated', data: member });
};

exports.removeMember = async (req, res) => {
  const member = await TeamMember.findOne({ where: { id: req.params.id, owner_id: req.userId } });
  if (!member) throw new AppError('Team member not found', 404);

  await member.destroy();
  res.json({ success: true, message: 'Team member removed' });
};
