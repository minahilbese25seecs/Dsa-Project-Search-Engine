"""Find related words by comparing the directions of GloVe word vectors."""
import math


def load_vectors(path):
    vectors = {}
    dimensions = None
    with open(path, encoding="utf-8") as file:
        for line in file:
            parts = line.split()
            if not parts:
                continue
            if dimensions is None and len(parts) == 2 and all(part.isdigit() for part in parts):
                dimensions = int(parts[1])  # optional word2vec vocabulary/dimension header
                continue
            if len(parts) < 3:
                raise ValueError("Expected a word followed by at least two vector components.")
            word = parts[0]
            values = [float(value) for value in parts[1:]]
            if dimensions is None:
                dimensions = len(values)
            if len(values) != dimensions or not all(math.isfinite(value) for value in values):
                raise ValueError("Embedding rows must have the same dimensions and finite values.")
            length = math.sqrt(sum(value * value for value in values))
            if length:
                vectors[word] = [value / length for value in values]
    return vectors


def related_words(word, vectors, lexicon):
    if word not in vectors:
        return []
    matches = []
    for other, vector in vectors.items():
        if other == word or other not in lexicon:
            continue
        # Both vectors have length 1, so their dot product is cosine similarity.
        similarity = sum(a * b for a, b in zip(vectors[word], vector))
        if similarity >= 0.70:
            matches.append((similarity, other))
    matches.sort(reverse=True)
    return [other for similarity, other in matches[:2]]
