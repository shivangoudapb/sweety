import * as readingsService from '../services/readings.service.js';

export async function create(req, res) {
  const reading = await readingsService.createReading(req.user.id, req.body);
  res.status(201).json({ data: reading });
}

export async function list(req, res) {
  const result = await readingsService.listReadings(req.user.id, req.query);
  res.status(200).json({ data: result.readings, pagination: result.pagination });
}

export async function update(req, res) {
  const reading = await readingsService.updateReadingForUser(
    req.user.id,
    Number(req.params.id),
    req.body,
  );
  res.status(200).json({ data: reading });
}

export async function remove(req, res) {
  await readingsService.deleteReadingForUser(req.user.id, Number(req.params.id));
  res.status(204).send();
}
