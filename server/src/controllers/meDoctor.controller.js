import * as meDoctorService from '../services/meDoctor.service.js';

export async function getDoctor(req, res) {
  const data = await meDoctorService.getMyDoctor(req.user.id);
  res.status(200).json({ data });
}

export async function linkDoctor(req, res) {
  const data = await meDoctorService.linkMyDoctor(req.user.id, req.body.doctorEmail);
  res.status(200).json({ data });
}

export async function unlinkDoctor(req, res) {
  await meDoctorService.unlinkMyDoctor(req.user.id);
  res.status(204).send();
}
