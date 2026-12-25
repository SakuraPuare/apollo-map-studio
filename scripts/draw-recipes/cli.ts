import { main } from './extract';

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
