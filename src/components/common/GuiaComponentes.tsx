import { Aviso, Boton, CampoArea, CampoTexto, Cargando, CasillaVerificacion, EstadoError, EstadoVacio, Insignia, Interruptor, Paginacion, Selector } from '../ui/primitives';
import { Tabla } from '../ui/Tabla';
import { Modal, ModalConfirmacion } from '../ui/Modal';
import { PageLayout } from '../../features/pages/PageLayout';
import { useState } from 'react';

/** Página de muestra (solo DEV): cada componente + variantes. */
export function GuiaComponentes() {
  const [modal, setModal] = useState(false); const [conf, setConf] = useState(false); const [on, setOn] = useState(true); const [pag, setPag] = useState(1);
  return (
    <PageLayout title="Guía de componentes" eyebrow="DEV">
      <div className="container qc-prose">
        <h2>Botón</h2><div style={{display:'flex',gap:'0.5rem',flexWrap:'wrap'}}><Boton variante="principal">Principal</Boton><Boton variante="secundario">Secundario</Boton><Boton variante="peligro">Peligro</Boton><Boton cargando>Cargando</Boton></div>
        <h2>Campos</h2><CampoTexto label="Texto" placeholder="…" /><CampoArea label="Área" /><Selector label="Selector"><option>A</option><option>B</option></Selector><CasillaVerificacion label="Casilla" /><Interruptor label="Interruptor" checked={on} onChange={setOn} />
        <h2>Avisos</h2><Aviso tipo="success">Éxito</Aviso><Aviso tipo="info">Información</Aviso><Aviso tipo="error">Error</Aviso>
        <h2>Insignias</h2><Insignia variante="activo">Activo</Insignia> <Insignia variante="inactivo">Inactivo</Insignia> <Insignia variante="verificacion">Verificado</Insignia>
        <h2>Estados</h2><Cargando /><EstadoError mensaje="Falló" /><EstadoVacio />
        <h2>Tabla</h2><Tabla columnas={[{key:'nombre',titulo:'Nombre',sortable:true}]} filas={[{nombre:'A'},{nombre:'B'}] as Record<string,unknown>[]} pageSize={5} />
        <h2>Paginación</h2><Paginacion page={pag} pageSize={10} total={30} onPage={setPag} />
        <h2>Modal</h2><Boton onClick={()=>setModal(true)}>Abrir modal</Boton><Boton onClick={()=>setConf(true)}>Confirmar</Boton>
        <Modal abierto={modal} onCerrar={()=>setModal(false)} titulo="Modal"><p>Contenido</p></Modal>
        <ModalConfirmacion abierto={conf} onCerrar={()=>setConf(false)} onConfirmar={()=>{}} titulo="¿Seguro?" mensaje="Acción" peligro />
      </div>
    </PageLayout>
  );
}
