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
    subtitle: string;
    gameMode: string;
    drinkingMode: string;
    startButton: string;
    gameModes: {
      drinkIf: { title: string; description: string };
      customQuestions: { title: string; description: string };
      mostLikely: { title: string; description: string };
      neverHaveI: { title: string; description: string };
      truthOrDare: { title: string; description: string };
      wouldYouRather: { title: string; description: string };
      comingSoon: string;
    };
  };
  game: {
    drinkIf: string;
    mostLikely: string;
    neverHaveI: string;
    wouldYouRather: string;
    endGame: string;
    endGameConfirm: string;
    endGameMessage: string;
    previous: string;
    next: string;
    waitingForHost: string;
    loadingGame: string;
    errorEndingGame: string;
    optionA: string;
    optionB: string;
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
      title: 'Game Setup',
      subtitle: 'Choose your game mode and style',
      gameMode: 'GAME MODE',
      drinkingMode: 'DRINKING MODE',
      startButton: 'Start Game',
      gameModes: {
        drinkIf: { title: 'Drink If...', description: 'Answer prompts and match with others' },
        customQuestions: { title: 'Custom Questions', description: 'Create your own questions together' },
        mostLikely: { title: 'Most Likely To...', description: 'Vote on who fits the prompt' },
        neverHaveI: { title: 'Never Have I Ever', description: 'Share secrets and surprises' },
        truthOrDare: { title: 'Truth or Dare', description: 'Classic party game with a twist' },
        wouldYouRather: { title: 'Would You Rather', description: 'Choose between two options' },
        comingSoon: 'Coming Soon',
      },
    },
    game: {
      drinkIf: 'Drink If...',
      mostLikely: 'Most Likely To...',
      neverHaveI: 'Never Have I Ever',
      wouldYouRather: 'Would You Rather?',
      endGame: 'End Game',
      endGameConfirm: 'Are you sure you want to end the game? All players will return to the lobby.',
      endGameMessage: 'Game ended',
      previous: 'Previous',
      next: 'Next',
      waitingForHost: 'Waiting for host to read the question...',
      loadingGame: 'Loading game...',
      errorEndingGame: 'Failed to end game. Please try again.',
      optionA: 'Option A',
      optionB: 'Option B',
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
      title: 'Spilloppsett',
      subtitle: 'Velg spillmodus og stil',
      gameMode: 'SPILLMODUS',
      drinkingMode: 'DRIKKEMODUS',
      startButton: 'Start Spill',
      gameModes: {
        drinkIf: { title: 'Drikk Hvis...', description: 'Svar på spørsmål og match med andre' },
        customQuestions: { title: 'Egne Spørsmål', description: 'Lag dine egne spørsmål sammen' },
        mostLikely: { title: 'Mest Sannsynlig Til...', description: 'Stem på hvem som passer best' },
        neverHaveI: { title: 'Jeg Har Aldri', description: 'Del hemmeligheter og overraskelser' },
        truthOrDare: { title: 'Sannhet eller Konsekvens', description: 'Klassisk partyspill med en vri' },
        wouldYouRather: { title: 'Ville Du Heller', description: 'Velg mellom to alternativer' },
        comingSoon: 'Kommer Snart',
      },
    },
    game: {
      drinkIf: 'Drikk Hvis...',
      mostLikely: 'Mest Sannsynlig Til...',
      neverHaveI: 'Jeg Har Aldri',
      wouldYouRather: 'Ville Du Heller?',
      endGame: 'Avslutt Spill',
      endGameConfirm: 'Er du sikker på at du vil avslutte spillet? Alle spillere vil gå tilbake til lobbyen.',
      endGameMessage: 'Spillet avsluttet',
      previous: 'Forrige',
      next: 'Neste',
      waitingForHost: 'Venter på at vert skal lese spørsmålet...',
      loadingGame: 'Laster spill...',
      errorEndingGame: 'Kunne ikke avslutte spillet. Vennligst prøv igjen.',
      optionA: 'Alternativ A',
      optionB: 'Alternativ B',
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
      subtitle: 'Elige tu modo de juego y estilo',
      gameMode: 'MODO DE JUEGO',
      drinkingMode: 'MODO DE BEBIDA',
      startButton: 'Iniciar Juego',
      gameModes: {
        drinkIf: { title: 'Bebe Si...', description: 'Responde y encuentra coincidencias' },
        customQuestions: { title: 'Preguntas Personalizadas', description: 'Crea tus propias preguntas juntos' },
        mostLikely: { title: 'Más Probable Que...', description: 'Vota por quién encaja mejor' },
        neverHaveI: { title: 'Yo Nunca', description: 'Comparte secretos y sorpresas' },
        truthOrDare: { title: 'Verdad o Reto', description: 'Juego de fiesta clásico con un giro' },
        wouldYouRather: { title: 'Preferirías', description: 'Elige entre dos opciones' },
        comingSoon: 'Próximamente',
      },
    },
    game: {
      drinkIf: 'Bebe Si...',
      mostLikely: 'Más Probable Que...',
      neverHaveI: 'Yo Nunca',
      wouldYouRather: '¿Preferirías?',
      endGame: 'Terminar Juego',
      endGameConfirm: '¿Estás seguro de que quieres terminar el juego? Todos los jugadores volverán al lobby.',
      endGameMessage: 'Juego terminado',
      previous: 'Anterior',
      next: 'Siguiente',
      waitingForHost: 'Esperando a que el anfitrión lea la pregunta...',
      loadingGame: 'Cargando juego...',
      errorEndingGame: 'No se pudo terminar el juego. Por favor, inténtalo de nuevo.',
      optionA: 'Opción A',
      optionB: 'Opción B',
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
      subtitle: 'Choisissez votre mode de jeu et votre style',
      gameMode: 'MODE DE JEU',
      drinkingMode: 'MODE DE BOISSON',
      startButton: 'Démarrer le Jeu',
      gameModes: {
        drinkIf: { title: 'Buvez Si...', description: 'Répondez et trouvez des correspondances' },
        customQuestions: { title: 'Questions Personnalisées', description: 'Créez vos propres questions ensemble' },
        mostLikely: { title: 'Le Plus Susceptible De...', description: 'Votez pour qui correspond le mieux' },
        neverHaveI: { title: "Je N'ai Jamais", description: 'Partagez des secrets et des surprises' },
        truthOrDare: { title: 'Action ou Vérité', description: 'Jeu de fête classique avec une touche' },
        wouldYouRather: { title: 'Préféreriez-vous', description: 'Choisissez entre deux options' },
        comingSoon: 'Bientôt Disponible',
      },
    },
    game: {
      drinkIf: 'Buvez Si...',
      mostLikely: 'Le Plus Susceptible De...',
      neverHaveI: "Je N'ai Jamais",
      wouldYouRather: 'Préféreriez-vous?',
      endGame: 'Terminer le Jeu',
      endGameConfirm: 'Êtes-vous sûr de vouloir terminer le jeu? Tous les joueurs retourneront au lobby.',
      endGameMessage: 'Jeu terminé',
      previous: 'Précédent',
      next: 'Suivant',
      waitingForHost: "En attente que l'hôte lise la question...",
      loadingGame: 'Chargement du jeu...',
      errorEndingGame: 'Échec de la fin du jeu. Veuillez réessayer.',
      optionA: 'Option A',
      optionB: 'Option B',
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
      title: 'Spieleinrichtung',
      subtitle: 'Wähle deinen Spielmodus und Stil',
      gameMode: 'SPIELMODUS',
      drinkingMode: 'TRINKMODUS',
      startButton: 'Spiel Starten',
      gameModes: {
        drinkIf: { title: 'Trink Wenn...', description: 'Antworte und finde Übereinstimmungen' },
        customQuestions: { title: 'Eigene Fragen', description: 'Erstellt eure eigenen Fragen zusammen' },
        mostLikely: { title: 'Am Ehesten...', description: 'Stimmt ab, wer am besten passt' },
        neverHaveI: { title: 'Ich Habe Noch Nie', description: 'Teilt Geheimnisse und Überraschungen' },
        truthOrDare: { title: 'Wahrheit oder Pflicht', description: 'Klassisches Partyspiel mit einem Twist' },
        wouldYouRather: { title: 'Würdest Du Lieber', description: 'Wähle zwischen zwei Optionen' },
        comingSoon: 'Demnächst',
      },
    },
    game: {
      drinkIf: 'Trink Wenn...',
      mostLikely: 'Am Ehesten...',
      neverHaveI: 'Ich Habe Noch Nie',
      wouldYouRather: 'Würdest Du Lieber?',
      endGame: 'Spiel Beenden',
      endGameConfirm: 'Bist du sicher, dass du das Spiel beenden möchtest? Alle Spieler kehren zur Lobby zurück.',
      endGameMessage: 'Spiel beendet',
      previous: 'Zurück',
      next: 'Weiter',
      waitingForHost: 'Warten auf den Host, um die Frage zu lesen...',
      loadingGame: 'Spiel lädt...',
      errorEndingGame: 'Spiel konnte nicht beendet werden. Bitte versuche es erneut.',
      optionA: 'Option A',
      optionB: 'Option B',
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
