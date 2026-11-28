FROM eclipse-temurin:21-jdk-alpine

VOLUME /tmp

COPY Chat-Api/target/*.jar app.jar

ENTRYPOINT ["java","-jar","/app.jar"]

EXPOSE 8080
