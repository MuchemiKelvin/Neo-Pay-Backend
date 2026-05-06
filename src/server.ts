import app from './app';
import { env } from './config/env';

app.listen(env.port, () => {
  // eslint-disable-next-line no-console
  console.log(`neo-pay-backend running on port ${env.port}`);
});

