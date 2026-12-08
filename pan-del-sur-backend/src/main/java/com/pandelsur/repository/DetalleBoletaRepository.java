package com.pandelsur.repository;

import java.util.List;
import java.util.Optional;

import com.pandelsur.model.DetalleBoleta;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DetalleBoletaRepository extends JpaRepository<DetalleBoleta, Long> {

    List<DetalleBoleta> findAllByBoletaIdOrderByIdAsc(Long boletaId);

    Optional<DetalleBoleta> findByIdAndBoletaId(Long id, Long boletaId);

    long countByBoletaId(Long boletaId);

    boolean existsByBoletaIdAndFechaDevolucionIsNotNull(Long boletaId);
}