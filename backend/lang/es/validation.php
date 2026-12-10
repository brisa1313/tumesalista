<?php

// Mensajes de validación en español (los muestra la app cuando falta un dato o está mal escrito)
return [
    'required' => 'El campo :attribute es obligatorio.',
    'string' => 'El campo :attribute debe ser texto.',
    'integer' => 'El campo :attribute debe ser un número entero.',
    'numeric' => 'El campo :attribute debe ser un número.',
    'boolean' => 'El campo :attribute debe ser sí o no.',
    'array' => 'El campo :attribute debe ser una lista.',
    'email' => 'El campo :attribute debe ser un correo válido.',
    'in' => 'El valor de :attribute no es válido.',
    'exists' => 'El :attribute seleccionado no existe.',
    'unique' => 'Ya existe un registro con ese :attribute.',
    'regex' => 'El formato de :attribute no es válido.',
    'date_format' => 'El campo :attribute debe tener el formato :format.',
    'after_or_equal' => 'El campo :attribute debe ser una fecha igual o posterior a :date.',
    'gt' => ['numeric' => 'El campo :attribute debe ser mayor que :value.'],
    'between' => ['numeric' => 'El campo :attribute debe estar entre :min y :max.'],
    'size' => ['array' => 'El campo :attribute debe tener :size elementos.'],
    'min' => ['numeric' => 'El campo :attribute debe ser al menos :min.', 'string' => 'El campo :attribute debe tener al menos :min caracteres.'],
    'max' => ['numeric' => 'El campo :attribute no puede ser mayor que :max.', 'string' => 'El campo :attribute no puede tener más de :max caracteres.'],
    'attributes' => [
        'nombre' => 'nombre', 'capacidad' => 'capacidad', 'zona' => 'zona', 'descripcion' => 'descripción', 'categoria' => 'categoría',
        'precio' => 'precio', 'disponible' => 'disponible', 'titulo' => 'título', 'etiqueta' => 'beneficio', 'dias' => 'días', 'hasta' => 'hasta',
        'activa' => 'visible', 'mesaId' => 'mesa', 'fecha' => 'fecha', 'desde' => 'desde', 'motivo' => 'motivo', 'hora' => 'hora',
        'personas' => 'personas', 'dni' => 'DNI', 'nombres' => 'nombres', 'apellidos' => 'apellidos', 'celular' => 'celular', 'correo' => 'correo',
        'usuario' => 'usuario', 'clave' => 'contraseña', 'restauranteId' => 'restaurante', 'estado' => 'estado',
    ],
];
