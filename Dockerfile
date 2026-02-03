# Development environment for React TypeScript application
FROM node:20-slim

# Install additional development tools
RUN apt-get update && apt-get install -y \
    git \
    curl \
    vim \
    && rm -rf /var/lib/apt/lists/*

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install

# Install missing react-scripts dependency
RUN npm install react-scripts

# Install backend dependencies
RUN npm install express body-parser cors

# Copy the entire application
COPY . .

# Default to bash shell for development
CMD ["/bin/bash"]