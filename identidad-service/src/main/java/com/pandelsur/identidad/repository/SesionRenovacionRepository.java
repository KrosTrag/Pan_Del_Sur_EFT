package com.pandelsur.identidad.repository;

import java.util.Optional;

import com.pandelsur.identidad.model.SesionRenovacion;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface SesionRenovacionRepository
        extends JpaRepository<SesionRenovacion, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from SesionRenovacion s where s.tokenHash = :hash")
    Optional<SesionRenovacion> buscarParaActualizar(@Param("hash") String hash);
}