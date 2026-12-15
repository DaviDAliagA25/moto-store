import { evaluarPassword } from '../utils/password';

const ETIQUETAS = { debil: 'Débil', intermedia: 'Intermedia', fuerte: 'Fuerte' } as const;

/** Indicador visual de fortaleza (requisito 9) */
function PasswordStrength({ password }: { password: string }) {
  if (!password) return null;
  const { nivel, requisitos } = evaluarPassword(password);
  const lista: [boolean, string][] = [
    [requisitos.longitud, 'Mínimo 8 caracteres'],
    [requisitos.mayusMinus, 'Mayúsculas y minúsculas'],
    [requisitos.numero, 'Al menos un número'],
    [requisitos.simbolo, 'Al menos un símbolo (!@#$...)'],
    [requisitos.larga, '12 o más caracteres (para nivel fuerte)'],
  ];

  return (
    <div className="fuerza">
      <div className="fuerza-barra">
        <div className={`fuerza-relleno ${nivel}`} />
      </div>
      <strong className={`fuerza-texto ${nivel}`}>Contraseña {ETIQUETAS[nivel]}</strong>
      <ul>
        {lista.map(([ok, texto]) => (
          <li key={texto} className={ok ? 'cumple' : ''}>
            {ok ? '✔' : '○'} {texto}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default PasswordStrength;
