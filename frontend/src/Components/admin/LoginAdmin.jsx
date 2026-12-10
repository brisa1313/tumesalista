import { useState } from 'react'
import { api } from '../../api/endpoints'
import { useUi } from '../../context/UiContext'
import Logo from '../ui/Logo'

export default function LoginAdmin() {
  const { dispatch } = useUi()
  const [usuario, setUsuario] = useState('')
  const [clave, setClave] = useState('')
  const [ver, setVer] = useState(false)
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  const entrar = async (e) => {
    e.preventDefault()
    if (!usuario.trim() || !clave) return setError('Escribe tu usuario y contraseña.')
    setEnviando(true); setError('')
    try {
      const { data } = await api.login(usuario.trim(), clave)
      dispatch({ type: 'login', sesion: data })
    } catch (err) { setError(err.message) } finally { setEnviando(false) }
  }

  return (
    <section className="contenedor seccion login">
      <form className="card login__card" onSubmit={entrar} noValidate>
        <Logo />
        <h1 className="h2">Panel del restaurante</h1>
        <p className="muted">Ingresa con el usuario que te dio tumesalista.pe.</p>
        <label className="lbl" htmlFor="l-user">Usuario</label>
        <input id="l-user" className="input" autoComplete="username" value={usuario} onChange={(e) => setUsuario(e.target.value)} placeholder="admin.turestaurante" />
        <label className="lbl" htmlFor="l-pass">Contraseña</label>
        <div className="input-ojo">
          <input id="l-pass" className="input" type={ver ? 'text' : 'password'} autoComplete="current-password" value={clave} onChange={(e) => setClave(e.target.value)} />
          <button type="button" className="input-ojo__btn" onClick={() => setVer((v) => !v)} aria-label={ver ? 'Ocultar contraseña' : 'Mostrar contraseña'}>{ver ? 'Ocultar' : 'Ver'}</button>
        </div>
        {error && <p className="aviso aviso--error" role="alert">{error}</p>}
        <button className="btn btn--full" disabled={enviando}>{enviando ? 'Ingresando…' : 'Ingresar'}</button>
        <details className="demo-usuarios">
          <summary>Usuarios de prueba</summary>
          <ul><li>admin.nonna / nonna123</li><li>admin.norteno / norte123</li><li>admin.sakura / sakura123</li><li>admin.brasa / brasa123</li></ul>
        </details>
      </form>
    </section>
  )
}
