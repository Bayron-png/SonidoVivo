function MapaUbicacion() {
  return (
    <section
      className="pedido-ubicacion mt-4 p-3 p-md-4 bg-white rounded border shadow-sm"
      aria-labelledby="pedido-ubicacion-titulo"
    >
      <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3 mb-3">
        <div>
          <h2 id="pedido-ubicacion-titulo" className="h4 fw-bold mb-1">
            Sonido Vivo
          </h2>
          <p className="text-muted mb-0">
            Ubicación referencial en Viña del Mar.
          </p>
        </div>
        <a
          className="btn btn-outline-primary flex-shrink-0"
          href="https://www.google.com/maps/search/?api=1&query=-33.010257700000004%2C-71.58275198916017"
          target="_blank"
          rel="noopener noreferrer"
        >
          Abrir en Google Maps
        </a>
      </div>
      <div className="pedido-mapa-contenedor rounded overflow-hidden">
        <iframe
          className="pedido-mapa"
          src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d26766.032860693762!2d-71.58275198916017!3d-33.010257700000004!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x9689ddc30b82c949%3A0x13bb1ba429567da7!2sAudiomusica!5e0!3m2!1ses-419!2scl!4v1796859547740!5m2!1ses-419!2scl"
          title="Mapa con la ubicación referencial de Sonido Vivo en Viña del Mar"
          allowFullScreen
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>
    </section>
  );
}

export default MapaUbicacion;
