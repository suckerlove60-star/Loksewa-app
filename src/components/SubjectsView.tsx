import React, { useState, useEffect } from 'react';
import { Subject, Topic, MCQQuestion, StudyMaterial } from '../types';
import { SubjectListView } from './subjects/SubjectListView';
import { TopicListView } from './subjects/TopicListView';
import { ReadingMaterialView } from './subjects/ReadingMaterialView';

interface SubjectsViewProps {
  subjects: Subject[];
  topics: Topic[];
  questions: MCQQuestion[];
  materials?: StudyMaterial[];
  initialSubjectId?: string | null;
  initialTopicId?: string | null;
  onSelectTopic: (subjectId: string, topicId?: string) => void;
  onBack: () => void;
}

export const SubjectsView: React.FC<SubjectsViewProps> = ({
  subjects,
  topics,
  questions,
  materials = [],
  initialSubjectId = null,
  initialTopicId = null,
  onSelectTopic,
  onBack
}) => {
  // Navigation State Machine for the 3 Levels:
  // Level 1: selectedSubjectId === null (Subject List)
  // Level 2: selectedSubjectId !== null && selectedTopicId === null (Topic List)
  // Level 3: selectedSubjectId !== null && selectedTopicId !== null (Reading Material)
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(initialSubjectId);
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(initialTopicId);

  // Sync if initial props change
  useEffect(() => {
    if (initialSubjectId !== undefined) {
      setSelectedSubjectId(initialSubjectId);
    }
  }, [initialSubjectId]);

  useEffect(() => {
    if (initialTopicId !== undefined) {
      setSelectedTopicId(initialTopicId);
    }
  }, [initialTopicId]);

  // Scroll to top whenever the level changes
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [selectedSubjectId, selectedTopicId]);

  const currentSubject = subjects.find(s => s.id === selectedSubjectId && s.active);
  const subjectTopics = currentSubject 
    ? topics.filter(t => t.subjectId === currentSubject.id && t.active)
    : [];
  const currentTopic = subjectTopics.find(t => t.id === selectedTopicId);

  return (
    <div className="max-w-3xl mx-auto pb-16">
      {/* LEVEL 1: SUBJECT LIST */}
      {!selectedSubjectId && (
        <SubjectListView
          subjects={subjects}
          topics={topics}
          questions={questions}
          onSelectSubject={(subjectId) => {
            setSelectedSubjectId(subjectId);
            setSelectedTopicId(null);
          }}
          onBack={onBack}
        />
      )}

      {/* LEVEL 2: TOPIC LIST FOR SELECTED SUBJECT */}
      {selectedSubjectId && currentSubject && !selectedTopicId && (
        <TopicListView
          subject={currentSubject}
          topics={topics}
          questions={questions}
          onSelectTopic={(topicId) => {
            setSelectedTopicId(topicId);
          }}
          onBackToSubjects={() => {
            setSelectedSubjectId(null);
            setSelectedTopicId(null);
          }}
          onPracticeSubject={(subjectId) => {
            onSelectTopic(subjectId);
          }}
        />
      )}

      {/* LEVEL 3: READING MATERIAL FOR SELECTED TOPIC */}
      {selectedSubjectId && currentSubject && selectedTopicId && currentTopic && (
        <ReadingMaterialView
          subject={currentSubject}
          topic={currentTopic}
          allSubjectTopics={subjectTopics}
          questions={questions}
          materials={materials}
          onBackToTopics={() => {
            setSelectedTopicId(null);
          }}
          onBackToSubjects={() => {
            setSelectedSubjectId(null);
            setSelectedTopicId(null);
          }}
          onNavigateToTopic={(nextOrPrevTopicId) => {
            setSelectedTopicId(nextOrPrevTopicId);
          }}
          onPracticeTopic={(subjectId, topicId) => {
            onSelectTopic(subjectId, topicId);
          }}
        />
      )}
    </div>
  );
};
