import React, { useEffect, useState } from 'react';
import { 
  Box, Button, VStack, HStack, Text, Heading, 
  List, ListItem, IconButton, Input, useDisclosure,
  Modal, ModalOverlay, ModalContent, ModalHeader, 
  ModalBody, ModalCloseButton, ModalFooter, Badge,
  Spinner, Flex, Icon
} from '@chakra-ui/react';
import { FiCloud, FiSave, FiDownload, FiTrash2, FiLogOut, FiUser } from 'react-icons/fi';
import { useAuthStore } from '../../store/useAuthStore';
import { useStore } from '../../store/useStore';
import { db, storage } from '../../services/firebase';
import { collection, addDoc, query, where, getDocs, deleteDoc, doc, orderBy } from 'firebase/firestore';
import { ref, uploadString, getDownloadURL, deleteObject } from 'firebase/storage';
import Papa from 'papaparse';
import { parseCsvText } from '../../services/csv';
import { toaster } from '../ui/toaster';

export default function CloudFileManager({ isOpen, onClose }) {
  const { user, login, logout, loading } = useAuthStore();
  const { headers, rawByTicket, setTrades, setHeaders, setRawByTicket, resetAll } = useStore();
  
  const [files, setFiles] = useState([]);
  const [fileName, setFileName] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);

  // Cargar archivos al abrir o al loguearse
  useEffect(() => {
    if (user && isOpen) {
      loadFiles();
    }
  }, [user, isOpen]);

  const loadFiles = async () => {
    if (!user) return;
    setIsLoadingFiles(true);
    try {
      const q = query(
        collection(db, 'files'), 
        where('userId', '==', user.uid),
        orderBy('createdAt', 'desc')
      );
      const querySnapshot = await getDocs(q);
      const loadedFiles = [];
      querySnapshot.forEach((doc) => {
        loadedFiles.push({ id: doc.id, ...doc.data() });
      });
      setFiles(loadedFiles);
    } catch (error) {
      console.error("Error loading files:", error);
      toaster.create({
        title: "Error al cargar archivos",
        description: error.message,
        type: "error"
      });
    } finally {
      setIsLoadingFiles(false);
    }
  };

  const handleSave = async () => {
    if (!fileName.trim()) {
      toaster.create({ title: "Nombre requerido", type: "warning" });
      return;
    }
    if (!headers || headers.length === 0 || Object.keys(rawByTicket).length === 0) {
      toaster.create({ title: "No hay datos para guardar", type: "warning" });
      return;
    }

    setIsSaving(true);
    try {
      // 1. Reconstruir CSV
      const rows = Object.values(rawByTicket);
      const csvContent = Papa.unparse({ fields: headers, data: rows });
      
      // 2. Guardar en Storage
      const fileRef = ref(storage, `users/${user.uid}/files/${Date.now()}_${fileName}.csv`);
      await uploadString(fileRef, csvContent);
      const downloadURL = await getDownloadURL(fileRef);

      // 3. Guardar metadatos en Firestore
      await addDoc(collection(db, 'files'), {
        userId: user.uid,
        name: fileName,
        url: downloadURL,
        storagePath: fileRef.fullPath,
        createdAt: new Date().toISOString(),
        rowCount: rows.length,
        size: csvContent.length
      });

      toaster.create({ title: "Archivo guardado correctamente", type: "success" });
      setFileName('');
      loadFiles();
    } catch (error) {
      console.error("Error saving file:", error);
      toaster.create({ title: "Error al guardar", description: error.message, type: "error" });
    } finally {
      setIsSaving(false);
    }
  };

  const handleLoad = async (file) => {
    try {
      const response = await fetch(file.url);
      const csvText = await response.text();
      
      const { normalized, fields, rawByTicket: newRaw, missing } = await parseCsvText(csvText);
      
      if (missing.length) {
        toaster.create({ title: "Error en archivo", description: `Faltan columnas: ${missing.join(', ')}`, type: "error" });
        return;
      }

      setHeaders(fields);
      setRawByTicket(newRaw);
      setTrades(normalized);
      
      toaster.create({ title: "Archivo cargado", type: "success" });
      onClose();
    } catch (error) {
      console.error("Error loading file:", error);
      toaster.create({ title: "Error al cargar", description: error.message, type: "error" });
    }
  };

  const handleDelete = async (file) => {
    if (!window.confirm(`¿Estás seguro de eliminar "${file.name}"?`)) return;

    try {
      // 1. Eliminar de Storage
      const fileRef = ref(storage, file.storagePath);
      await deleteObject(fileRef);

      // 2. Eliminar de Firestore
      await deleteDoc(doc(db, 'files', file.id));

      toaster.create({ title: "Archivo eliminado", type: "success" });
      loadFiles();
    } catch (error) {
      console.error("Error deleting file:", error);
      toaster.create({ title: "Error al eliminar", description: error.message, type: "error" });
    }
  };

  if (!isOpen) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="xl">
      <ModalOverlay />
      <ModalContent bg="gray.900" color="white">
        <ModalHeader borderBottomWidth="1px" borderColor="gray.700">
          Gestión de Archivos en la Nube
        </ModalHeader>
        <ModalCloseButton />
        
        <ModalBody py={6}>
          {loading ? (
            <Flex justify="center" align="center" h="200px">
              <Spinner />
            </Flex>
          ) : !user ? (
            <VStack spacing={6} py={10}>
              <Icon as={FiCloud} boxSize={16} color="blue.400" />
              <Heading size="md">Inicia sesión para guardar tu historial</Heading>
              <Text color="gray.400" textAlign="center">
                Guarda tus análisis y accede a ellos desde cualquier lugar con tu cuenta de Google.
              </Text>
              <Button leftIcon={<FiUser />} colorScheme="blue" onClick={login}>
                Iniciar con Google
              </Button>
            </VStack>
          ) : (
            <VStack spacing={6} align="stretch">
              {/* Header Usuario */}
              <HStack justify="space-between" bg="gray.800" p={4} borderRadius="md">
                <HStack>
                  {user.photoURL && <img src={user.photoURL} alt="Avatar" style={{ width: 32, borderRadius: '50%' }} />}
                  <VStack align="start" spacing={0}>
                    <Text fontWeight="bold">{user.displayName}</Text>
                    <Text fontSize="xs" color="gray.400">{user.email}</Text>
                  </VStack>
                </HStack>
                <Button size="sm" variant="ghost" colorScheme="red" onClick={logout} leftIcon={<FiLogOut />}>
                  Salir
                </Button>
              </HStack>

              {/* Guardar Nuevo */}
              <Box borderWidth="1px" borderColor="gray.700" p={4} borderRadius="md">
                <Text mb={2} fontWeight="bold">Guardar Workspace Actual</Text>
                <HStack>
                  <Input 
                    placeholder="Nombre del análisis..." 
                    value={fileName} 
                    onChange={(e) => setFileName(e.target.value)}
                    bg="gray.800"
                    border="none"
                  />
                  <Button 
                    colorScheme="green" 
                    leftIcon={<FiSave />} 
                    onClick={handleSave}
                    isLoading={isSaving}
                  >
                    Guardar
                  </Button>
                </HStack>
              </Box>

              {/* Lista de Archivos */}
              <Box>
                <Text mb={2} fontWeight="bold">Mis Archivos Guardados</Text>
                {isLoadingFiles ? (
                  <Flex justify="center" py={4}><Spinner size="sm" /></Flex>
                ) : files.length === 0 ? (
                  <Text color="gray.500" fontStyle="italic">No tienes archivos guardados.</Text>
                ) : (
                  <List spacing={3} maxH="300px" overflowY="auto">
                    {files.map(file => (
                      <ListItem key={file.id} p={3} bg="gray.800" borderRadius="md" _hover={{ bg: 'gray.700' }}>
                        <HStack justify="space-between">
                          <VStack align="start" spacing={0}>
                            <Text fontWeight="bold">{file.name}</Text>
                            <Text fontSize="xs" color="gray.400">
                              {new Date(file.createdAt).toLocaleDateString()} • {Math.round(file.size / 1024)} KB
                            </Text>
                          </VStack>
                          <HStack>
                            <Button size="sm" colorScheme="blue" leftIcon={<FiDownload />} onClick={() => handleLoad(file)}>
                              Cargar
                            </Button>
                            <IconButton 
                              size="sm" 
                              colorScheme="red" 
                              variant="ghost" 
                              icon={<FiTrash2 />} 
                              onClick={() => handleDelete(file)} 
                              aria-label="Eliminar"
                            />
                          </HStack>
                        </HStack>
                      </ListItem>
                    ))}
                  </List>
                )}
              </Box>
            </VStack>
          )}
        </ModalBody>

        <ModalFooter borderTopWidth="1px" borderColor="gray.700">
          <Button variant="ghost" mr={3} onClick={onClose}>
            Cerrar
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
