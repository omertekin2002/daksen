// Cuts the subject out of the portrait background. Nothing about the person is altered.
import {removeBackground} from '@imgly/background-removal-node';
import fs from 'node:fs';
const blob = await removeBackground('file://' + process.cwd() + '/assets/portrait_rgb.png', {model: 'medium', output: {format: 'image/png'}});
fs.writeFileSync('assets/cutout.png', Buffer.from(await blob.arrayBuffer()));
