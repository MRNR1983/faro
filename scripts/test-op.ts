import { procesarNotaCompleta } from './pipeline';

const notaPrueba = "En conferencia, Arturo Castillo opinó que Taddei podría ir a la cárcel por los delitos de enriquecimiento ilícito. Por otro lado, el INEGI confirmó que la inflación subió un 4% en octubre.";
procesarNotaCompleta(notaPrueba, "2026-10-30T12:00:00-06:00", "https://ejemplo.com/nota2").catch(console.error);
