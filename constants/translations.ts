export type Language = 'en' | 'no' | 'es' | 'fr' | 'de';

export interface LanguageInfo {
  code: Language;
  name: string;
  flag: string;
  nativeName: string;
}

export const LANGUAGES: LanguageInfo[] = [
  { code: 'en', name: 'English', flag: '🇬🇧', nativeName: 'English' },
  { code: 'no', name: 'Norwegian', flag: '🇳🇴', nativeName: 'Norsk' },
  { code: 'es', name: 'Spanish', flag: '🇪🇸', nativeName: 'Español' },
  { code: 'fr', name: 'French', flag: '🇫🇷', nativeName: 'Français' },
  { code: 'de', name: 'German', flag: '🇩🇪', nativeName: 'Deutsch' },
];

export type Translations = {
  common: {
    loading: string;
    error: string;
    cancel: string;
    confirm: string;
    save: string;
    delete: string;
    edit: string;
    back: string;
  };
  home: {
    title: string;
    subtitle: string;
    createRoom: string;
    joinRoom: string;
  };
  createRoom: {
    title: string;
    subtitle: string;
    namePlaceholder: string;
    createButton: string;
    errorCreatingRoom: string;
  };
  joinRoom: {
    title: string;
    subtitle: string;
    namePlaceholder: string;
    codePlaceholder: string;
    joinButton: string;
    errorJoiningRoom: string;
    roomNotFound: string;
  };
  lobby: {
    title: string;
    roomCode: string;
    players: string;
    waitingForHost: string;
    startGame: string;
    leaveRoom: string;
    leaveRoomConfirm: string;
    removePlayer: string;
    removePlayerConfirm: string;
    hostBadge: string;
    youLabel: string;
    waitingSolo: string;
    waitingSoloSub: string;
  };
  config: {
    title: string;
    gameMode: string;
    drinkingMode: string;
    startButton: string;
  };
  game: {
    drinkIf: string;
    endGame: string;
    endGameConfirm: string;
    endGameMessage: string;
    previous: string;
    next: string;
    waitingForHost: string;
    loadingGame: string;
    errorEndingGame: string;
  };
  customQuestions: {
    title: string;
    subtitle: string;
    placeholder: string;
    addButton: string;
    startGame: string;
    waitingForQuestions: string;
    questionsInBank: string;
  };
};

export const translations: Record<Language, Translations> = {
  en: {
    common: {
      loading: 'Loading...',
      error: 'Error',
      cancel: 'Cancel',
      confirm: 'Confirm',
      save: 'Save',
      delete: 'Delete',
      edit: 'Edit',
      back: 'Back',
    },
    home: {
      title: 'Pass & Pour',
      subtitle: 'The ultimate party game',
      createRoom: 'Create Room',
      joinRoom: 'Join Room',
    },
    createRoom: {
      title: 'Create Room',
      subtitle: 'Start a new game',
      namePlaceholder: 'Your Name',
      createButton: 'Create Room',
      errorCreatingRoom: 'Error creating room',
    },
    joinRoom: {
      title: 'Join Room',
      subtitle: 'Enter room code',
      namePlaceholder: 'Your Name',
      codePlaceholder: 'Room Code',
      joinButton: 'Join Room',
      errorJoiningRoom: 'Error joining room',
      roomNotFound: 'Room not found',
    },
    lobby: {
      title: 'Room Lobby',
      roomCode: 'ROOM CODE',
      players: 'Players',
      waitingForHost: 'Waiting for host to start the game',
      startGame: 'Start Game',
      leaveRoom: 'Leave Room',
      leaveRoomConfirm: 'Are you sure you want to leave?',
      removePlayer: 'Remove Player',
      removePlayerConfirm: 'Remove {name} from the room?',
      hostBadge: 'Host',
      youLabel: 'You',
      waitingSolo: 'You can start solo or wait for friends!',
      waitingSoloSub: 'Share the room code to invite more players',
    },
    config: {
      title: 'Game Configuration',
      gameMode: 'Select Game Mode',
      drinkingMode: 'Select Drinking Mode',
      startButton: 'Start Game',
    },
    game: {
      drinkIf: 'Drink If...',
      endGame: 'End Game',
      endGameConfirm: 'Are you sure you want to end the game? All players will return to the lobby.',
      endGameMessage: 'Game ended',
      previous: 'Previous',
      next: 'Next',
      waitingForHost: 'Waiting for host to read the question...',
      loadingGame: 'Loading game...',
      errorEndingGame: 'Failed to end game. Please try again.',
    },
    customQuestions: {
      title: 'Create Questions',
      subtitle: 'Add your own questions',
      placeholder: 'Type your question...',
      addButton: 'Add Question',
      startGame: 'Start Game',
      waitingForQuestions: 'Waiting for players to create questions...',
      questionsInBank: 'questions in bank',
    },
  },
  no: {
    common: {
      loading: 'Laster...',
      error: 'Feil',
      cancel: 'Avbryt',
      confirm: 'Bekreft',
      save: 'Lagre',
      delete: 'Slett',
      edit: 'Rediger',
      back: 'Tilbake',
    },
    home: {
      title: 'Pass & Pour',
      subtitle: 'Det ultimate party-spillet',
      createRoom: 'Opprett Rom',
      joinRoom: 'Bli med i Rom',
    },
    createRoom: {
      title: 'Opprett Rom',
      subtitle: 'Start et nytt spill',
      namePlaceholder: 'Ditt Navn',
      createButton: 'Opprett Rom',
      errorCreatingRoom: 'Feil ved oppretting av rom',
    },
    joinRoom: {
      title: 'Bli med i Rom',
      subtitle: 'Skriv inn romkode',
      namePlaceholder: 'Ditt Navn',
      codePlaceholder: 'Romkode',
      joinButton: 'Bli med',
      errorJoiningRoom: 'Feil ved å bli med i rom',
      roomNotFound: 'Rom ikke funnet',
    },
    lobby: {
      title: 'Rom Lobby',
      roomCode: 'ROMKODE',
      players: 'Spillere',
      waitingForHost: 'Venter på at vert skal starte spillet',
      startGame: 'Start Spill',
      leaveRoom: 'Forlat Rom',
      leaveRoomConfirm: 'Er du sikker på at du vil forlate?',
      removePlayer: 'Fjern Spiller',
      removePlayerConfirm: 'Fjern {name} fra rommet?',
      hostBadge: 'Vert',
      youLabel: 'Deg',
      waitingSolo: 'Du kan starte solo eller vente på venner!',
      waitingSoloSub: 'Del romkoden for å invitere flere spillere',
    },
    config: {
      title: 'Spillkonfigurasjon',
      gameMode: 'Velg Spillmodus',
      drinkingMode: 'Velg Drikkemodus',
      startButton: 'Start Spill',
    },
    game: {
      drinkIf: 'Drikk Hvis...',
      endGame: 'Avslutt Spill',
      endGameConfirm: 'Er du sikker på at du vil avslutte spillet? Alle spillere vil gå tilbake til lobbyen.',
      endGameMessage: 'Spillet avsluttet',
      previous: 'Forrige',
      next: 'Neste',
      waitingForHost: 'Venter på at vert skal lese spørsmålet...',
      loadingGame: 'Laster spill...',
      errorEndingGame: 'Kunne ikke avslutte spillet. Vennligst prøv igjen.',
    },
    customQuestions: {
      title: 'Lag Spørsmål',
      subtitle: 'Legg til dine egne spørsmål',
      placeholder: 'Skriv inn spørsmålet ditt...',
      addButton: 'Legg til Spørsmål',
      startGame: 'Start Spill',
      waitingForQuestions: 'Venter på at spillere skal lage spørsmål...',
      questionsInBank: 'spørsmål i banken',
    },
  },
  es: {
    common: {
      loading: 'Cargando...',
      error: 'Error',
      cancel: 'Cancelar',
      confirm: 'Confirmar',
      save: 'Guardar',
      delete: 'Eliminar',
      edit: 'Editar',
      back: 'Atrás',
    },
    home: {
      title: 'Pass & Pour',
      subtitle: 'El mejor juego de fiesta',
      createRoom: 'Crear Sala',
      joinRoom: 'Unirse a Sala',
    },
    createRoom: {
      title: 'Crear Sala',
      subtitle: 'Iniciar un nuevo juego',
      namePlaceholder: 'Tu Nombre',
      createButton: 'Crear Sala',
      errorCreatingRoom: 'Error al crear la sala',
    },
    joinRoom: {
      title: 'Unirse a Sala',
      subtitle: 'Ingresa el código de la sala',
      namePlaceholder: 'Tu Nombre',
      codePlaceholder: 'Código de Sala',
      joinButton: 'Unirse',
      errorJoiningRoom: 'Error al unirse a la sala',
      roomNotFound: 'Sala no encontrada',
    },
    lobby: {
      title: 'Sala de Espera',
      roomCode: 'CÓDIGO DE SALA',
      players: 'Jugadores',
      waitingForHost: 'Esperando a que el anfitrión inicie el juego',
      startGame: 'Iniciar Juego',
      leaveRoom: 'Salir de la Sala',
      leaveRoomConfirm: '¿Estás seguro de que quieres salir?',
      removePlayer: 'Eliminar Jugador',
      removePlayerConfirm: '¿Eliminar a {name} de la sala?',
      hostBadge: 'Anfitrión',
      youLabel: 'Tú',
      waitingSolo: '¡Puedes empezar solo o esperar a tus amigos!',
      waitingSoloSub: 'Comparte el código de la sala para invitar a más jugadores',
    },
    config: {
      title: 'Configuración del Juego',
      gameMode: 'Seleccionar Modo de Juego',
      drinkingMode: 'Seleccionar Modo de Bebida',
      startButton: 'Iniciar Juego',
    },
    game: {
      drinkIf: 'Bebe Si...',
      endGame: 'Terminar Juego',
      endGameConfirm: '¿Estás seguro de que quieres terminar el juego? Todos los jugadores volverán al lobby.',
      endGameMessage: 'Juego terminado',
      previous: 'Anterior',
      next: 'Siguiente',
      waitingForHost: 'Esperando a que el anfitrión lea la pregunta...',
      loadingGame: 'Cargando juego...',
      errorEndingGame: 'No se pudo terminar el juego. Por favor, inténtalo de nuevo.',
    },
    customQuestions: {
      title: 'Crear Preguntas',
      subtitle: 'Agrega tus propias preguntas',
      placeholder: 'Escribe tu pregunta...',
      addButton: 'Agregar Pregunta',
      startGame: 'Iniciar Juego',
      waitingForQuestions: 'Esperando a que los jugadores creen preguntas...',
      questionsInBank: 'preguntas en el banco',
    },
  },
  fr: {
    common: {
      loading: 'Chargement...',
      error: 'Erreur',
      cancel: 'Annuler',
      confirm: 'Confirmer',
      save: 'Enregistrer',
      delete: 'Supprimer',
      edit: 'Modifier',
      back: 'Retour',
    },
    home: {
      title: 'Pass & Pour',
      subtitle: 'Le jeu de fête ultime',
      createRoom: 'Créer une Salle',
      joinRoom: 'Rejoindre une Salle',
    },
    createRoom: {
      title: 'Créer une Salle',
      subtitle: 'Commencer une nouvelle partie',
      namePlaceholder: 'Votre Nom',
      createButton: 'Créer la Salle',
      errorCreatingRoom: 'Erreur lors de la création de la salle',
    },
    joinRoom: {
      title: 'Rejoindre une Salle',
      subtitle: 'Entrez le code de la salle',
      namePlaceholder: 'Votre Nom',
      codePlaceholder: 'Code de la Salle',
      joinButton: 'Rejoindre',
      errorJoiningRoom: 'Erreur lors de la connexion à la salle',
      roomNotFound: 'Salle non trouvée',
    },
    lobby: {
      title: 'Lobby de la Salle',
      roomCode: 'CODE DE LA SALLE',
      players: 'Joueurs',
      waitingForHost: "En attente que l'hôte démarre le jeu",
      startGame: 'Démarrer le Jeu',
      leaveRoom: 'Quitter la Salle',
      leaveRoomConfirm: 'Êtes-vous sûr de vouloir partir?',
      removePlayer: 'Retirer le Joueur',
      removePlayerConfirm: 'Retirer {name} de la salle?',
      hostBadge: 'Hôte',
      youLabel: 'Vous',
      waitingSolo: 'Vous pouvez commencer seul ou attendre vos amis!',
      waitingSoloSub: 'Partagez le code de la salle pour inviter plus de joueurs',
    },
    config: {
      title: 'Configuration du Jeu',
      gameMode: 'Sélectionner le Mode de Jeu',
      drinkingMode: 'Sélectionner le Mode de Boisson',
      startButton: 'Démarrer le Jeu',
    },
    game: {
      drinkIf: 'Buvez Si...',
      endGame: 'Terminer le Jeu',
      endGameConfirm: 'Êtes-vous sûr de vouloir terminer le jeu? Tous les joueurs retourneront au lobby.',
      endGameMessage: 'Jeu terminé',
      previous: 'Précédent',
      next: 'Suivant',
      waitingForHost: "En attente que l'hôte lise la question...",
      loadingGame: 'Chargement du jeu...',
      errorEndingGame: 'Échec de la fin du jeu. Veuillez réessayer.',
    },
    customQuestions: {
      title: 'Créer des Questions',
      subtitle: 'Ajoutez vos propres questions',
      placeholder: 'Tapez votre question...',
      addButton: 'Ajouter une Question',
      startGame: 'Démarrer le Jeu',
      waitingForQuestions: 'En attente que les joueurs créent des questions...',
      questionsInBank: 'questions dans la banque',
    },
  },
  de: {
    common: {
      loading: 'Lädt...',
      error: 'Fehler',
      cancel: 'Abbrechen',
      confirm: 'Bestätigen',
      save: 'Speichern',
      delete: 'Löschen',
      edit: 'Bearbeiten',
      back: 'Zurück',
    },
    home: {
      title: 'Pass & Pour',
      subtitle: 'Das ultimative Partyspiel',
      createRoom: 'Raum Erstellen',
      joinRoom: 'Raum Beitreten',
    },
    createRoom: {
      title: 'Raum Erstellen',
      subtitle: 'Neues Spiel starten',
      namePlaceholder: 'Dein Name',
      createButton: 'Raum Erstellen',
      errorCreatingRoom: 'Fehler beim Erstellen des Raums',
    },
    joinRoom: {
      title: 'Raum Beitreten',
      subtitle: 'Raumcode eingeben',
      namePlaceholder: 'Dein Name',
      codePlaceholder: 'Raumcode',
      joinButton: 'Beitreten',
      errorJoiningRoom: 'Fehler beim Beitreten des Raums',
      roomNotFound: 'Raum nicht gefunden',
    },
    lobby: {
      title: 'Raum-Lobby',
      roomCode: 'RAUMCODE',
      players: 'Spieler',
      waitingForHost: 'Warten auf den Host, um das Spiel zu starten',
      startGame: 'Spiel Starten',
      leaveRoom: 'Raum Verlassen',
      leaveRoomConfirm: 'Bist du sicher, dass du gehen möchtest?',
      removePlayer: 'Spieler Entfernen',
      removePlayerConfirm: '{name} aus dem Raum entfernen?',
      hostBadge: 'Host',
      youLabel: 'Du',
      waitingSolo: 'Du kannst alleine starten oder auf Freunde warten!',
      waitingSoloSub: 'Teile den Raumcode, um weitere Spieler einzuladen',
    },
    config: {
      title: 'Spielkonfiguration',
      gameMode: 'Spielmodus Auswählen',
      drinkingMode: 'Trinkmodus Auswählen',
      startButton: 'Spiel Starten',
    },
    game: {
      drinkIf: 'Trink Wenn...',
      endGame: 'Spiel Beenden',
      endGameConfirm: 'Bist du sicher, dass du das Spiel beenden möchtest? Alle Spieler kehren zur Lobby zurück.',
      endGameMessage: 'Spiel beendet',
      previous: 'Zurück',
      next: 'Weiter',
      waitingForHost: 'Warten auf den Host, um die Frage zu lesen...',
      loadingGame: 'Spiel lädt...',
      errorEndingGame: 'Spiel konnte nicht beendet werden. Bitte versuche es erneut.',
    },
    customQuestions: {
      title: 'Fragen Erstellen',
      subtitle: 'Füge deine eigenen Fragen hinzu',
      placeholder: 'Gib deine Frage ein...',
      addButton: 'Frage Hinzufügen',
      startGame: 'Spiel Starten',
      waitingForQuestions: 'Warten auf Spieler, um Fragen zu erstellen...',
      questionsInBank: 'Fragen in der Bank',
    },
  },
};
