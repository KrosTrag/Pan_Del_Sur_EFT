package com.pandelsur.service;

import java.util.Optional;

import com.pandelsur.dto.CategoriaRequest;
import com.pandelsur.exception.ApiException;
import com.pandelsur.repository.CategoriaRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CategoriaServiceTest {

    @Mock
    private CategoriaRepository categoriaRepository;

    @InjectMocks
    private CategoriaService categoriaService;

    @Test
    void rechazaUnaCategoriaConNombreDuplicado() {
        when(categoriaRepository.existsByNombreIgnoreCase("Pan")).thenReturn(true);

        ApiException error = assertThrows(ApiException.class,
                () -> categoriaService.crear(new CategoriaRequest("  Pan  ")));

        assertEquals(HttpStatus.CONFLICT, error.getEstado());
        assertEquals("Ya existe una categoría con ese nombre.", error.getMessage());
        verify(categoriaRepository, never()).save(any());
    }

    @Test
    void devuelveNoEncontradaCuandoLaCategoriaNoExiste() {
        when(categoriaRepository.findById(999L)).thenReturn(Optional.empty());

        ApiException error = assertThrows(ApiException.class,
                () -> categoriaService.buscar(999L));

        assertEquals(HttpStatus.NOT_FOUND, error.getEstado());
        assertEquals("Categoría no encontrada.", error.getMessage());
    }
}